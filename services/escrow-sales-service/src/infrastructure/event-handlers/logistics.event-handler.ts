import { Controller, Inject } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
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
        this.logger.info('Package generated event received', {
            packageId: event.packageId,
            orderId: event.orderId,
            sellerId: event.sellerId,
            deliveryId: event.deliveryId
        });

        try {
            const escrow = await this.escrowRepository.findByOrderAndSeller(event.orderId, event.sellerId);

            if (!escrow) {
                this.logger.warn('No escrow found for package generated event', {
                    packageId: event.packageId,
                    orderId: event.orderId,
                    sellerId: event.sellerId
                });
                return;
            }

            if (escrow.shippingId === event.deliveryId) {
                this.logger.info('Escrow already linked to delivery ID', {
                    escrowId: escrow.id,
                    packageId: event.packageId,
                    deliveryId: event.deliveryId
                });
                return;
            }

            const escrowWithShipping = escrow.assignShipping(event.deliveryId);
            await this.escrowRepository.update(escrowWithShipping);

            this.logger.info('Escrow updated with shipping ID from package generation', {
                escrowId: escrow.id,
                packageId: event.packageId,
                deliveryId: event.deliveryId,
                orderId: event.orderId,
                sellerId: event.sellerId
            });
        } catch (error) {
            this.logger.error('Failed to process package generated event', error as Error, {
                packageId: event.packageId,
                orderId: event.orderId,
                sellerId: event.sellerId
            });
            throw error;
        }
    }

    @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_STEP_COMPLETED)
    async handlePackageStepCompleted(@Payload() event: PackageStepCompletedEvent): Promise<void> {
        const requiredFields = ['packageId', 'deliveryId', 'orderId', 'sellerId', 'buyerId', 'previousStepId'];
        const missingFields = requiredFields.filter(field => !event?.[field]);

        if (missingFields.length > 0) {
            this.logger.error(
                'Missing required fields in package step completed event',
                new Error(`Missing fields: ${missingFields.join(', ')}`)
            );
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Package step completed event received', {
            packageId: event.packageId,
            deliveryId: event.deliveryId,
            orderId: event.orderId,
            sellerId: event.sellerId,
            previousStepId: event.previousStepId,
            previousStepRecipientType: event.previousStepRecipientType,
            previousStepPriceFcfa: event.previousStepPriceFcfa,
            previousStepPaidBy: event.previousStepPaidBy
        });

        try {
            const escrow = await this.escrowRepository.findByOrderAndSeller(event.orderId, event.sellerId);

            if (escrow) {
                const shippedEscrow = this.projectEscrowAsShipped(escrow, event.deliveryId);

                if (shippedEscrow.status !== escrow.status || shippedEscrow.shippingId !== escrow.shippingId) {
                    await this.escrowRepository.update(shippedEscrow);
                }
            }

            if (event.previousStepRecipientType === 'BUYER') {
                return;
            }

            const order = await this.orderRepository.findById(event.orderId);
            if (!order) {
                this.logger.warn('Order not found while projecting partial shipment', {
                    orderId: event.orderId,
                    packageId: event.packageId
                });
                return;
            }

            if (order.isPaymentConfirmed) {
                await this.orderRepository.update(order.markAsPartiallyShipped());

                this.logger.info('Order projected to PARTIALLY_SHIPPED', {
                    orderId: order.id,
                    packageId: event.packageId,
                    sellerId: event.sellerId
                });
            }
        } catch (error) {
            this.logger.error('Error processing package step completed event', error as Error, {
                packageId: event.packageId,
                deliveryId: event.deliveryId,
                orderId: event.orderId
            });
            throw error;
        }
    }

    @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED)
    async handlePackageDelivered(@Payload() event: PackageDeliveredEvent): Promise<void> {
        const requiredFields = ['packageId', 'deliveryId', 'orderId', 'buyerId', 'sellerId', 'finalScannerId'];
        const missingFields = requiredFields.filter(field => !event?.[field]);

        if (missingFields.length > 0) {
            this.logger.error(
                'Missing required fields in package delivered event',
                new Error(`Missing fields: ${missingFields.join(', ')}`)
            );
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Package delivered event received', {
            packageId: event.packageId,
            deliveryId: event.deliveryId,
            orderId: event.orderId,
            buyerId: event.buyerId,
            sellerId: event.sellerId,
            trackingCode: event.trackingCode
        });

        try {
            const escrow = await this.escrowRepository.findByOrderAndSeller(event.orderId, event.sellerId);

            if (!escrow) {
                this.logger.warn('No escrow found for package delivered event', {
                    packageId: event.packageId,
                    orderId: event.orderId,
                    sellerId: event.sellerId
                });
                return;
            }

            const wasUnderReview = escrow.isUnderReview;
            const reviewedEscrow = await this.startEscrowReviewFromDeliveryEvent(escrow, event);
            const order = await this.orderRepository.findById(event.orderId);

            if (!order) {
                this.logger.warn('Order not found while projecting delivery status', {
                    orderId: event.orderId,
                    packageId: event.packageId
                });
                return;
            }

            const escrows = await this.escrowRepository.findByOrderId(order.id);
            await this.projectOrderFromEscrows(order, escrows);

            if (!wasUnderReview && reviewedEscrow.isUnderReview) {
                const payload: EscrowUnderReviewEventPayload = {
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
                    packageId: event.packageId,
                    deliveryId: event.deliveryId,
                    underReviewAt: reviewedEscrow.underReviewAt?.toISOString(),
                    confirmedBy: event.finalScannerId,
                    relayPointId: event.relayPointId ?? null,
                    sourceEvent: KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED
                };

                await this.kafkaProducer.sendEscrowUnderReview(payload);
            }
        } catch (error) {
            this.logger.error('Error processing package delivered event', error as Error, {
                packageId: event.packageId,
                deliveryId: event.deliveryId,
                orderId: event.orderId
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
