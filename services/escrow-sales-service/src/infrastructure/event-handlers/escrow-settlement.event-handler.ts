import { Controller, Inject } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';
import { ESCROW_REPOSITORY, ORDER_REPOSITORY } from '../../application/common/injection-tokens';
import { EscrowRepository } from '../../application/ports/escrow.repository';
import { OrderRepository } from '../../application/ports/order.repository';
import { Escrow } from '../../domain/entities/escrow.entity';
import { Order } from '../../domain/entities/order.entity';
import { OrderCompletedEventPublisher } from '../services/order-completed-event.publisher';

type EscrowSettlementEvent = {
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    amount: number;
    shippingId?: string | null;
    sourceEvent?: string;
};

@Controller()
export class EscrowSettlementEventHandler {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly orderCompletedPublisher: OrderCompletedEventPublisher,
        private readonly logger: LoggerService
    ) { }

    @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLEMENT_IN_PROGRESS)
    async handleSettlementInProgress(@Payload() event: EscrowSettlementEvent): Promise<void> {
        await this.transitionSettlement(unwrapKafkaPayload(event), 'SETTLEMENT_IN_PROGRESS');
    }

    @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLED)
    async handleSettled(@Payload() event: EscrowSettlementEvent): Promise<void> {
        await this.transitionSettlement(unwrapKafkaPayload(event), 'SETTLED');
    }

    private async transitionSettlement(
        event: EscrowSettlementEvent,
        targetStatus: 'SETTLEMENT_IN_PROGRESS' | 'SETTLED'
    ): Promise<void> {
        if (!event?.escrowId || !event?.orderId || !event?.sellerId) {
            this.logger.warn(`Skipping invalid ${targetStatus} event`, { event });
            return;
        }

        const escrow = await this.escrowRepository.findById(event.escrowId);
        if (!escrow) {
            this.logger.warn('Escrow not found during settlement transition', {
                escrowId: event.escrowId,
                targetStatus,
            });
            return;
        }

        let updatedEscrow = escrow;
        if (targetStatus === 'SETTLEMENT_IN_PROGRESS' && escrow.canStartSettlement()) {
            updatedEscrow = await this.escrowRepository.update(escrow.markSettlementInProgress());
        }

        if (targetStatus === 'SETTLED' && escrow.canBeSettled()) {
            updatedEscrow = await this.escrowRepository.update(escrow.settle());
        }

        if (updatedEscrow.status === escrow.status) {
            return;
        }

        const order = await this.orderRepository.findById(event.orderId);
        if (!order) {
            return;
        }

        const escrows = await this.escrowRepository.findByOrderId(order.id);
        await this.projectOrderFromEscrows(order, escrows);
    }

    private async projectOrderFromEscrows(order: Order, escrows: Escrow[]): Promise<void> {
        if (escrows.length === 0) {
            return;
        }

        // PARTIALLY_DELIVERED compte comme "expédié" mais pas "livré"
        const shippedCount = escrows.filter((escrow) =>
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
        const deliveredCount = escrows.filter((escrow) =>
            [
                'DELIVERED',
                'UNDER_REVIEW',
                'READY_FOR_SETTLEMENT',
                'SETTLEMENT_IN_PROGRESS',
                'SETTLED',
            ].includes(escrow.status)
        ).length;
        const settledCount = escrows.filter((escrow) => escrow.status === 'SETTLED').length;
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
            const completedOrder = await this.orderRepository.update(projectedOrder.complete());
            await this.orderCompletedPublisher.publish(completedOrder);
        }
    }
}
