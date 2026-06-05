import { Controller, Inject } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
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
    depositCity: string;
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

interface DeliveryStatusSummary {
    deliveryId: string;
    status: 'DELIVERED' | 'IN_PROGRESS' | 'PENDING';
}

interface PackageDeliveredEvent {
    packageId: string;
    deliveryId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    depositCity: string;
    deliveredAt?: string;
    completedAt?: string;
    finalScannerId: string;
    trackingCode: string;
    relayPointId?: string | null;
    sellerDeliverySummary: DeliveryStatusSummary[];
    allSellerDeliveriesDelivered: boolean;
    allOrderDeliveriesDelivered: boolean;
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
    deliveryIds: string[];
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

    @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_GENERATED)
    async handlePackageGenerated(@Payload() event: PackageGeneratedEvent): Promise<void> {
        const payload = unwrapKafkaPayload(event);
        this.logger.info('Package generated event received', {
            packageId: payload.packageId,
            orderId: payload.orderId,
            sellerId: payload.sellerId,
            deliveryId: payload.deliveryId,
            depositCity: payload.depositCity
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

            if (escrow.deliveryIds.includes(payload.deliveryId)) {
                this.logger.info('Escrow already linked to delivery ID — skipping', {
                    escrowId: escrow.id,
                    packageId: payload.packageId,
                    deliveryId: payload.deliveryId
                });
                return;
            }

            const updatedEscrow = escrow.addDeliveryId(payload.deliveryId);
            await this.escrowRepository.update(updatedEscrow);

            this.logger.info('Escrow updated with delivery ID from package generation', {
                escrowId: escrow.id,
                packageId: payload.packageId,
                deliveryId: payload.deliveryId,
                orderId: payload.orderId,
                sellerId: payload.sellerId,
                deliveryIds: updatedEscrow.deliveryIds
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

                const deliveryIdsChanged =
                    shippedEscrow.deliveryIds.length !== escrow.deliveryIds.length ||
                    shippedEscrow.deliveryIds.some((id, i) => id !== escrow.deliveryIds[i]);

                if (shippedEscrow.status !== escrow.status || deliveryIdsChanged) {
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
            trackingCode: payload.trackingCode,
            depositCity: payload.depositCity,
            allSellerDeliveriesDelivered: payload.allSellerDeliveriesDelivered,
            allOrderDeliveriesDelivered: payload.allOrderDeliveriesDelivered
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
            let reviewedEscrow: Escrow;

            if (payload.allSellerDeliveriesDelivered) {
                // Toutes les livraisons du vendeur sont terminées → DELIVERED → UNDER_REVIEW
                reviewedEscrow = await this.startEscrowReviewFromDeliveryEvent(escrow, payload);
            } else {
                // Livraison partielle → PARTIALLY_DELIVERED
                let partialEscrow = escrow.addDeliveryId(payload.deliveryId);
                partialEscrow = partialEscrow.markAsPartiallyDelivered();
                reviewedEscrow = await this.escrowRepository.update(partialEscrow);

                this.logger.info('Escrow marked as partially delivered', {
                    escrowId: escrow.id,
                    orderId: payload.orderId,
                    sellerId: payload.sellerId,
                    deliveryId: payload.deliveryId,
                    depositCity: payload.depositCity,
                    deliveryIds: reviewedEscrow.deliveryIds
                });
            }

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
                    deliveryIds: reviewedEscrow.deliveryIds,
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

        if (!projectedEscrow.deliveryIds.includes(deliveryId) && projectedEscrow.isFundsLocked) {
            projectedEscrow = projectedEscrow.addDeliveryId(deliveryId);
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

        if (projectedEscrow.isShipped || projectedEscrow.isPartiallyDelivered) {
            projectedEscrow = projectedEscrow.markAsDelivered();
        }

        if (projectedEscrow.isDelivered) {
            projectedEscrow = projectedEscrow.startReview();
        }

        const deliveryIdsChanged =
            projectedEscrow.deliveryIds.length !== escrow.deliveryIds.length ||
            projectedEscrow.deliveryIds.some((id, i) => id !== escrow.deliveryIds[i]);

        if (
            projectedEscrow.status !== escrow.status ||
            deliveryIdsChanged ||
            projectedEscrow.underReviewAt?.getTime() !== escrow.underReviewAt?.getTime()
        ) {
            projectedEscrow = await this.escrowRepository.update(projectedEscrow);
        }

        this.logger.info('Escrow projected from package delivery event', {
            escrowId: projectedEscrow.id,
            orderId: projectedEscrow.orderId,
            sellerId: projectedEscrow.sellerId,
            status: projectedEscrow.status,
            deliveryIds: projectedEscrow.deliveryIds
        });

        return projectedEscrow;
    }

    private async projectOrderFromEscrows(order: Order, escrows: Escrow[]): Promise<void> {
        if (escrows.length === 0) {
            return;
        }

        // PARTIALLY_DELIVERED compte comme "expédié" (mouvement en cours) mais pas "livré"
        const shippedCount = escrows.filter(escrow =>
            [
                'SHIPPED',
                'PARTIALLY_DELIVERED',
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

        if (settledCount === totalEscrows && projectedOrder.isFullyDelivered && !projectedOrder.isCompleted) {
            projectedOrder = await this.orderRepository.update(projectedOrder.complete());
            await this.publishOrderCompletedEvent(projectedOrder);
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

    /**
     * Émet `escrow.order.completed` lorsqu'une commande atteint COMPLETED.
     * `isFirstCompleted` indique s'il s'agit de la toute première commande
     * complétée de l'acheteur (utilisé pour le bonus 1er achat côté payments).
     */
    private async publishOrderCompletedEvent(order: Order): Promise<void> {
        try {
            const completedCount = await this.orderRepository.countByBuyerIdAndStatus(
                order.buyerId,
                'COMPLETED',
            );
            const isFirstCompleted = completedCount <= 1;

            await this.kafkaProducer.emit(KAFKA_EVENTS['escrow-sales-service'].ORDER_COMPLETED, {
                orderId: order.id,
                buyerId: order.buyerId,
                totalAmountInCents: order.totalAmount,
                isFirstCompleted,
                completedAt: new Date().toISOString(),
            });

            this.logger.info('escrow.order.completed event published', {
                orderId: order.id,
                buyerId: order.buyerId,
                isFirstCompleted,
            });
        } catch (error) {
            // Ne pas faire échouer la projection si l'émission échoue.
            this.logger.error('Failed to publish escrow.order.completed event', error as Error, {
                orderId: order.id,
                buyerId: order.buyerId,
            });
        }
    }
}
