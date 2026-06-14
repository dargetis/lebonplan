import { Inject, Injectable } from '@nestjs/common';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';

import { ORDER_REPOSITORY, ESCROW_REPOSITORY } from '../../../common/injection-tokens';
import { Result } from '../../../common/result';
import { OrderRepository } from '../../../ports/order.repository';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { DomainError } from '../../../../domain/errors/domain.error';
import { ConfirmDeliveryCommand } from './confirm-delivery.command';
import { Order } from '../../../../domain/entities/order.entity';
import { OrderCompletedEventPublisher } from '../../../../infrastructure/services/order-completed-event.publisher';

interface ConfirmDeliveryOrderItemResponse {
    itemId: string;
    announceId: string;
    sellerId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    unitPriceInFCFA: number;
    originalUnitPrice: number;
    originalUnitPriceInFCFA: number;
    totalPrice: number;
    totalPriceInFCFA: number;
    discountAmount: number;
    discountPercentage: number;
    hasCoupon: boolean;
    couponId?: string;
}

interface ConfirmDeliveryOrderResponse {
    orderId: string;
    buyerId: string;
    status: string;
    fulfillmentMode: 'MANUAL' | 'LOGISTICS';
    totalAmount: number;
    totalAmountInFCFA: number;
    totalItems: number;
    uniqueSellers: string[];
    buyerPhone: string;
    buyerEmail: string;
    relayPointId: string | null;
    createdAt: Date;
    updatedAt: Date;
    items: ConfirmDeliveryOrderItemResponse[];
}

export interface ConfirmDeliveryResponse {
    success: boolean;
    message: string;
    order: ConfirmDeliveryOrderResponse;
}

@Injectable()
export class ConfirmDeliveryUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly orderCompletedPublisher: OrderCompletedEventPublisher,
        private readonly logger: LoggerService,
    ) { }

    async execute(command: ConfirmDeliveryCommand, requestLogger?: LoggerService): Promise<Result<ConfirmDeliveryResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('ConfirmDeliveryUseCase', {
            orderId: command.orderId,
            buyerId: command.buyerId,
        });

        try {
            if (!command.orderId?.trim()) {
                return Result.failure('Invalid orderId provided');
            }

            if (!command.buyerId?.trim()) {
                return Result.failure('Invalid buyerId provided');
            }

            const cleanOrderId = command.orderId.trim();
            const cleanBuyerId = command.buyerId.trim();

            const order = await this.orderRepository.findById(cleanOrderId);
            if (!order) {
                return Result.failure('Order not found');
            }

            if (order.buyerId !== cleanBuyerId) {
                return Result.failure('Not authorized to confirm delivery for this order');
            }

            if (!order.isManualFulfillment) {
                return Result.failure('Delivery confirmation is only available for manual fulfillment orders');
            }

            if (order.isCompleted) {
                return Result.success({
                    success: true,
                    message: 'Delivery already confirmed.',
                    order: this.mapOrder(order),
                });
            }

            if (!order.isPaymentConfirmed) {
                return Result.failure(`Cannot confirm delivery for order with status: ${order.status}`);
            }

            const escrows = await this.escrowRepository.findByOrderId(order.id);
            if (escrows.length === 0) {
                return Result.failure('No escrows found for this order');
            }

            for (const escrow of escrows) {
                const updatedEscrow = escrow.confirmManualDelivery();

                if (updatedEscrow !== escrow) {
                    const savedEscrow = await this.escrowRepository.update(updatedEscrow);
                    await this.kafkaProducer.sendEscrowReadyForSettlement({
                        escrowId: savedEscrow.id,
                        orderId: savedEscrow.orderId,
                        buyerId: savedEscrow.buyerId,
                        sellerId: savedEscrow.sellerId,
                        financialOwnerType: 'USER',
                        financialOwnerId: savedEscrow.sellerId,
                        counterpartyType: 'USER',
                        counterpartyId: savedEscrow.buyerId,
                        platformOwnerId: 'lebonplan',
                        amount: savedEscrow.amount,
                        amountInFCFA: savedEscrow.amountInFCFA,
                        shippingId: savedEscrow.deliveryIds[0] ?? null,
                        readyForSettlementAt: savedEscrow.readyForSettlementAt?.toISOString(),
                        settlementTrigger: 'BUYER_CONFIRMED_MANUAL',
                        sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_READY_FOR_SETTLEMENT,
                    });
                }
            }

            const completedOrder = await this.orderRepository.update(order.complete());
            await this.orderCompletedPublisher.publish(completedOrder);

            const response: ConfirmDeliveryResponse = {
                success: true,
                message: 'Delivery confirmed successfully',
                order: this.mapOrder(completedOrder),
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmDeliveryUseCase', true, duration, {
                orderId: completedOrder.id,
                buyerId: cleanBuyerId,
            });

            return Result.success(response);
        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmDeliveryUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in ConfirmDeliveryUseCase: ${error.message}`, {
                    orderId: command.orderId,
                    buyerId: command.buyerId,
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in ConfirmDeliveryUseCase', error as Error, {
                orderId: command.orderId,
                buyerId: command.buyerId,
            });
            return Result.failure('An unexpected error occurred while confirming delivery');
        }
    }

    private mapOrder(order: Order): ConfirmDeliveryOrderResponse {
        return {
            orderId: order.id,
            buyerId: order.buyerId,
            status: order.status,
            fulfillmentMode: order.fulfillmentMode,
            totalAmount: order.totalAmount,
            totalAmountInFCFA: order.totalAmountInFCFA,
            totalItems: order.totalItems,
            uniqueSellers: order.uniqueSellers,
            buyerPhone: order.buyerPhone,
            buyerEmail: order.buyerEmail,
            relayPointId: order.relayPointId,
            createdAt: order.createdAt,
            updatedAt: order.updatedAt,
            items: order.items.map((item) => ({
                itemId: item.id,
                announceId: item.announceId,
                sellerId: item.sellerId,
                name: item.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                unitPriceInFCFA: item.unitPriceInFCFA,
                originalUnitPrice: item.originalUnitPrice,
                originalUnitPriceInFCFA: item.originalUnitPriceInFCFA,
                totalPrice: item.totalPrice,
                totalPriceInFCFA: item.totalPriceInFCFA,
                discountAmount: item.discountAmount,
                discountPercentage: item.discountPercentage,
                hasCoupon: item.hasCoupon,
                couponId: item.couponId,
            })),
        };
    }
}
