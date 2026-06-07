import { Inject, Injectable } from '@nestjs/common';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';

import { ORDER_REPOSITORY } from '../../application/common/injection-tokens';
import { OrderRepository } from '../../application/ports/order.repository';
import { Order } from '../../domain/entities/order.entity';

/**
 * Émet `escrow.order.completed` lorsqu'une commande atteint le statut COMPLETED.
 * Centralise l'émission pour que le bonus 1er achat (payments-service) soit
 * déclenché quel que soit le chemin de finalisation (logistique, règlement, manuel).
 */
@Injectable()
export class OrderCompletedEventPublisher {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService,
  ) {}

  async publish(order: Order): Promise<void> {
    if (!order.isCompleted) {
      return;
    }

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
        completedAt: order.updatedAt.toISOString(),
      });

      this.logger.info('escrow.order.completed event published', {
        orderId: order.id,
        buyerId: order.buyerId,
        isFirstCompleted,
      });
    } catch (error) {
      // Ne pas faire échouer la finalisation si l'émission échoue.
      this.logger.error('Failed to publish escrow.order.completed event', error as Error, {
        orderId: order.id,
        buyerId: order.buyerId,
      });
    }
  }
}
