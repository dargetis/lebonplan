import { Controller, Inject } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaProducerService, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';

import { ESCROW_REPOSITORY, ORDER_REPOSITORY } from '../../application/common/injection-tokens';
import { EscrowRepository } from '../../application/ports/escrow.repository';
import { OrderRepository } from '../../application/ports/order.repository';
import { Escrow } from '../../domain/entities/escrow.entity';
import { Order } from '../../domain/entities/order.entity';

interface PackageGeneratedEvent {
    packageId: string;
    trackingCode: string;
    orderId: string;
    sellerId: string;
    buyerId: string;
    weightGrams: number;
    heightCm: number;
    widthCm: number;
    qrCodePath: string;
    deliveryId: string;
    timestamp: Date;
}

interface PackageStepCompletedEvent {
    packageId: string;
    deliveryId: string;
    orderId: string;
    sellerId: string;
    buyerId: string;
    previousStepId: string;
    previousStepDescription?: string;
    previousStepHandlerId?: string;
    previousStepRecipientType?: string;
    previousStepRecipientId?: string;
    previousStepHandlerType?: string;
    previousStepRelayPointId?: string | null;
    previousStepPriceFcfa?: number;
    previousStepPaidBy?: 'BUYER' | 'SELLER' | 'FREE';
    previousStepPricingRefs?: Array<Record<string, unknown>>;
    nextStepId?: string | null;
    nextStepDescription?: string | null;
    nextStepHandlerId?: string | null;
    nextStepHandlerType?: string | null;
    nextStepRecipientType?: string | null;
    nextStepRecipientId?: string | null;
    nextStepRelayPointId?: string | null;
    nextStepPriceFcfa?: number;
    nextStepPaidBy?: 'BUYER' | 'SELLER' | 'FREE';
    nextStepPricingRefs?: Array<Record<string, unknown>>;
    scannerId: string;
    scannerRole: string;
    location?: string;
    timestamp: Date;
}

interface PackageDeliveredEvent {
    packageId: string;
    deliveryId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    deliveredAt?: string;
    completedAt?: string;
    finalScannerId: string;
    trackingCode: string;
    relayPointId?: string | null;
}

type EscrowUnderReviewEventPayload = {
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    financialOwnerType: 'USER';
    financialOwnerId: string;
    counterpartyType: 'USER';
    counterpartyId: string;
    platformOwnerId: 'lebonplan';
    amount: number;
    amountInFCFA: number;
    shippingId?: string | null;
    packageId: string;
    deliveryId: string;
    underReviewAt?: string;
    confirmedBy: string;
    relayPointId?: string | null;
    sourceEvent: string;
};

@Controller()
export class LogisticsEventHandler {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    @MessagePattern(KAFKA_EVENTS['logistics-service'].PACKAGE_GENERATED)
    async handlePackageGenerated(@Payload() event: PackageGeneratedEvent): Promise<void> {
        const payload = unwrapKafkaPayload(event);
        this.logger.info('Package generated event received', {
            packageId: payload.packageId,
            orderId: payload.orderId,
            sellerId: payload.sellerId,
            deliveryId: payload.deliveryId
        });

        try {
            const escrow = await this.escrowRepository.findByOrderAndSeller(payload.orderId, payload.sellerId);

            if (!escrow) {
                this.logger.warn('No escrow found for package generated event', {
                    packageId: payload.packageId,
                    orderId: payload.orderId,
                    sellerId: payload.sellerId
                });
                return;
            }

            if (escrow.shippingId === payload.deliveryId) {
                this.logger.info('Escrow already linked to delivery ID', {
                    escrowId: escrow.id,
                    packageId: payload.packageId,
                    deliveryId: payload.deliveryId
                });
                return;
            }

            const escrowWithShipping = escrow.assignShipping(payload.deliveryId);
            await this.escrowRepository.update(escrowWithShipping);

            this.logger.info('Escrow updated with shipping ID from package generation', {
                escrowId: escrow.id,
                packageId: payload.packageId,
                deliveryId: payload.deliveryId,
                orderId: payload.orderId,
                sellerId: payload.sellerId
            });
        } catch (error) {
            this.logger.error('Failed to process package generated event', error as Error, {
                packageId: payload.packageId,
                orderId: payload.orderId,
                sellerId: payload.sellerId
            });
            throw error;
        }
    }

    @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_STEP_COMPLETED)
    async handlePackageStepCompleted(@Payload() event: PackageStepCompletedEvent): Promise<void> {
        const payload = unwrapKafkaPayload(event);
        const requiredFields = ['packageId', 'deliveryId', 'orderId', 'sellerId', 'buyerId', 'previousStepId'];
        const missingFields = requiredFields.filter(field => !payload?.[field]);

        if (missingFields.length > 0) {
            this.logger.error(
                'Missing required fields in package step completed event',
                new Error(`Missing fields: ${missingFields.join(', ')}`)
            );
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Package step completed event received', {
            packageId: payload.packageId,
            deliveryId: payload.deliveryId,
            orderId: payload.orderId,
            sellerId: payload.sellerId,
            previousStepId: payload.previousStepId,
            previousStepRecipientType: payload.previousStepRecipientType,
            previousStepPriceFcfa: payload.previousStepPriceFcfa,
            previousStepPaidBy: payload.previousStepPaidBy
        });

        try {
            const escrow = await this.escrowRepository.findByOrderAndSeller(payload.orderId, payload.sellerId);

            if (escrow) {
                const shippedEscrow = this.projectEscrowAsShipped(escrow, payload.deliveryId);

                if (shippedEscrow.status !== escrow.status || shippedEscrow.shippingId !== escrow.shippingId) {
                    await this.escrowRepository.update(shippedEscrow);
                }
            }

            if (payload.previousStepRecipientType === 'BUYER') {
                return;
            }

            const order = await this.orderRepository.findById(payload.orderId);
            if (!order) {
                this.logger.warn('Order not found while projecting partial shipment', {
                    orderId: payload.orderId,
                    packageId: payload.packageId
                });
                return;
            }

            if (order.isPaymentConfirmed) {
                await this.orderRepository.update(order.markAsPartiallyShipped());

                this.logger.info('Order projected to PARTIALLY_SHIPPED', {
                    orderId: order.id,
                    packageId: payload.packageId,
                    sellerId: payload.sellerId
                });
            }
        } catch (error) {
            this.logger.error('Error processing package step completed event', error as Error, {
                packageId: payload.packageId,
                deliveryId: payload.deliveryId,
                orderId: payload.orderId
            });
            throw error;
        }
    }

    @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED)
    async handlePackageDelivered(@Payload() event: PackageDeliveredEvent): Promise<void> {
        const payload = unwrapKafkaPayload(event);
        const requiredFields = ['packageId', 'deliveryId', 'orderId', 'buyerId', 'sellerId', 'finalScannerId'];
        const missingFields = requiredFields.filter(field => !payload?.[field]);

        if (missingFields.length > 0) {
            this.logger.error(
                'Missing required fields in package delivered event',
                new Error(`Missing fields: ${missingFields.join(', ')}`)
            );
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Package delivered event received', {
            packageId: payload.packageId,
            deliveryId: payload.deliveryId,
            orderId: payload.orderId,
            buyerId: payload.buyerId,
            sellerId: payload.sellerId,
            trackingCode: payload.trackingCode
        });

        try {
            const escrow = await this.escrowRepository.findByOrderAndSeller(payload.orderId, payload.sellerId);

            if (!escrow) {
                this.logger.warn('No escrow found for package delivered event', {
                    packageId: payload.packageId,
                    orderId: payload.orderId,
                    sellerId: payload.sellerId
                });
                return;
            }

            const wasUnderReview = escrow.isUnderReview;
            const reviewedEscrow = await this.startEscrowReviewFromDeliveryEvent(escrow, payload);
            const order = await this.orderRepository.findById(payload.orderId);

            if (!order) {
                this.logger.warn('Order not found while projecting delivery status', {
                    orderId: payload.orderId,
                    packageId: payload.packageId
                });
                return;
            }

            const escrows = await this.escrowRepository.findByOrderId(order.id);
            await this.projectOrderFromEscrows(order, escrows);

            if (!wasUnderReview && reviewedEscrow.isUnderReview) {
                const underReviewPayload: EscrowUnderReviewEventPayload = {
                    escrowId: reviewedEscrow.id,
                    orderId: reviewedEscrow.orderId,
                    buyerId: reviewedEscrow.buyerId,
                    sellerId: reviewedEscrow.sellerId,
                    financialOwnerType: 'USER',
                    financialOwnerId: reviewedEscrow.sellerId,
                    counterpartyType: 'USER',
                    counterpartyId: reviewedEscrow.buyerId,
                    platformOwnerId: 'lebonplan',
                    amount: reviewedEscrow.amount,
                    amountInFCFA: reviewedEscrow.amountInFCFA,
                    shippingId: reviewedEscrow.shippingId,
                    packageId: payload.packageId,
                    deliveryId: payload.deliveryId,
                    underReviewAt: reviewedEscrow.underReviewAt?.toISOString(),
                    confirmedBy: payload.finalScannerId,
                    relayPointId: payload.relayPointId ?? null,
                    sourceEvent: KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED
                };

                await this.kafkaProducer.sendEscrowUnderReview(underReviewPayload);
            }
        } catch (error) {
            this.logger.error('Error processing package delivered event', error as Error, {
                packageId: payload.packageId,
                deliveryId: payload.deliveryId,
                orderId: payload.orderId
            });
            throw error;
        }
    }

    private projectEscrowAsShipped(escrow: Escrow, deliveryId: string): Escrow {
        let projectedEscrow = escrow;

        if (!projectedEscrow.shippingId && projectedEscrow.isFundsLocked) {
            projectedEscrow = projectedEscrow.assignShipping(deliveryId);
        }

        if (projectedEscrow.isFundsLocked) {
            projectedEscrow = projectedEscrow.markAsShipped();
        }

        return projectedEscrow;
    }

    private async startEscrowReviewFromDeliveryEvent(
        escrow: Escrow,
        event: PackageDeliveredEvent
    ): Promise<Escrow> {
        let projectedEscrow = this.projectEscrowAsShipped(escrow, event.deliveryId);

        if (projectedEscrow.isShipped) {
            projectedEscrow = projectedEscrow.markAsDelivered();
        }

        if (projectedEscrow.isDelivered) {
            projectedEscrow = projectedEscrow.startReview();
        }

        if (
            projectedEscrow.status !== escrow.status ||
            projectedEscrow.shippingId !== escrow.shippingId ||
            projectedEscrow.underReviewAt?.getTime() !== escrow.underReviewAt?.getTime()
        ) {
            projectedEscrow = await this.escrowRepository.update(projectedEscrow);
        }

        this.logger.info('Escrow projected from package delivery event', {
            escrowId: projectedEscrow.id,
            orderId: projectedEscrow.orderId,
            sellerId: projectedEscrow.sellerId,
            status: projectedEscrow.status,
            shippingId: projectedEscrow.shippingId
        });

        return projectedEscrow;
    }

    private async projectOrderFromEscrows(order: Order, escrows: Escrow[]): Promise<void> {
        if (escrows.length === 0) {
            return;
        }

        const shippedCount = escrows.filter(escrow =>
            [
                'SHIPPED',
                'DELIVERED',
                'UNDER_REVIEW',
                'READY_FOR_SETTLEMENT',
                'SETTLEMENT_IN_PROGRESS',
                'SETTLED',
            ].includes(escrow.status)
        ).length;
        const deliveredCount = escrows.filter(escrow =>
            [
                'DELIVERED',
                'UNDER_REVIEW',
                'READY_FOR_SETTLEMENT',
                'SETTLEMENT_IN_PROGRESS',
                'SETTLED',
            ].includes(escrow.status)
        ).length;
        const settledCount = escrows.filter(escrow => escrow.status === 'SETTLED').length;
        const totalEscrows = escrows.length;

        let projectedOrder = order;

        if (shippedCount > 0 && projectedOrder.isPaymentConfirmed) {
            projectedOrder = await this.orderRepository.update(projectedOrder.markAsPartiallyShipped());
        }

        if (deliveredCount > 0 && deliveredCount < totalEscrows && !projectedOrder.isPartiallyDelivered) {
            projectedOrder = await this.orderRepository.update(projectedOrder.markAsPartiallyDelivered());
        }

        if (deliveredCount === totalEscrows && !projectedOrder.isFullyDelivered && !projectedOrder.isCompleted) {
            projectedOrder = await this.orderRepository.update(projectedOrder.markAsFullyDelivered());
        }

        if (settledCount === totalEscrows && projectedOrder.isFullyDelivered) {
            projectedOrder = await this.orderRepository.update(projectedOrder.complete());
        }

        this.logger.info('Order projected from escrow aggregate', {
            orderId: projectedOrder.id,
            status: projectedOrder.status,
            shippedCount,
            deliveredCount,
            settledCount,
            totalEscrows
        });
    }
}
