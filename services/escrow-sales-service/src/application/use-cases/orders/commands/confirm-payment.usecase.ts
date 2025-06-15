import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { ConfirmPaymentCommand } from './confirm-payment.command';
import { OrderRepository } from '../../../ports/order.repository';

import { ORDER_REPOSITORY } from '../../../common/injection-tokens';

export interface EscrowCreatedInfo {
    escrowId: string;
    sellerId: string;
    amount: number;
    amountInFCFA: number;
}

export interface ConfirmPaymentResponse {
    orderId: string;
    paymentId: string;
    totalAmount: number;
    totalAmountInFCFA: number;
    status: string;
    escrowsCreated: EscrowCreatedInfo[];
    message: string;
}

@Injectable()
export class ConfirmPaymentUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: ConfirmPaymentCommand, requestLogger?: LoggerService): Promise<Result<ConfirmPaymentResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('ConfirmPaymentUseCase', {
            orderId: command.orderId,
            paymentId: command.paymentId
        });

        try {
            // 1. Récupérer la commande
            const order = await this.orderRepository.findById(command.orderId);

            if (!order) {
                logger.warn('Order not found for payment confirmation', {
                    orderId: command.orderId,
                    paymentId: command.paymentId
                });
                return Result.failure('Order not found');
            }

            // 2. Vérifier l'état de la commande
            if (!order.isPaymentRequested) {
                logger.warn('Cannot confirm payment for order not in payment requested state', {
                    orderId: command.orderId,
                    status: order.status
                });
                return Result.failure(`Cannot confirm payment for order with status: ${order.status}`);
            }

            // 3. Confirmer le paiement et mettre à jour la commande
            const updatedOrder = order.confirmPayment();
            await this.orderRepository.update(updatedOrder);

            // 4. Demander la création des escrows pour chaque vendeur
            const escrowsCreated = await this.requestEscrowsCreation(updatedOrder, logger);

            // 5. Publier l'événement Kafka
            await this.publishPaymentConfirmedEvent(updatedOrder, escrowsCreated, command.paymentId, logger);

            // 6. Préparer la réponse
            const response: ConfirmPaymentResponse = {
                orderId: order.id,
                paymentId: command.paymentId,
                totalAmount: order.totalAmount,
                totalAmountInFCFA: order.totalAmountInFCFA,
                status: updatedOrder.status,
                escrowsCreated,
                message: `Payment confirmed successfully. ${escrowsCreated.length} escrow funds lock requested.`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmPaymentUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmPaymentUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in ConfirmPaymentUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    orderId: command.orderId,
                    paymentId: command.paymentId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in ConfirmPaymentUseCase', error as Error);
            return Result.failure('An unexpected error occurred while confirming payment');
        }
    }

    private async requestEscrowsCreation(order: any, logger: LoggerService): Promise<EscrowCreatedInfo[]> {
        const escrowsCreated: EscrowCreatedInfo[] = [];

        // Demander la création d'un escrow pour chaque vendeur
        for (const [sellerId, amount] of order.totalAmountBySeller) {
            try {
                const escrowId = uuidv4();

                // Publier événement pour créer l'escrow via méthode existante
                await this.kafkaProducer.sendEscrowFundsLocked({
                    escrowId,
                    orderId: order.id,
                    buyerId: order.buyerId,
                    sellerId,
                    amount
                }, logger.getCorrelationId());

                escrowsCreated.push({
                    escrowId,
                    sellerId,
                    amount,
                    amountInFCFA: amount / 100
                });

                logger.info('Escrow funds locked event requested for seller', {
                    escrowId,
                    orderId: order.id,
                    sellerId,
                    amount
                });

            } catch (error) {
                logger.error('Failed to request escrow funds lock for seller', error as Error, {
                    orderId: order.id,
                    sellerId,
                    amount
                });
                // Continue avec les autres vendeurs
            }
        }

        return escrowsCreated;
    }

    private async publishPaymentConfirmedEvent(
        order: any,
        escrowsCreated: EscrowCreatedInfo[],
        paymentId: string,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                orderId: order.id,
                buyerId: order.buyerId,
                paymentId,
                amount: order.totalAmount,
                status: order.status,
                escrowsCreated,
                uniqueSellers: order.uniqueSellers,
                confirmedAt: new Date()
            };

            await this.kafkaProducer.sendPaymentCompleted(payload, logger.getCorrelationId());

            logger.info('Payment confirmed event published to Kafka', {
                orderId: order.id,
                paymentId,
                escrowCount: escrowsCreated.length,
                topic: 'escrow.payment.completed'
            });
        } catch (error) {
            // Ne pas faire échouer le use case si l'événement Kafka échoue
            logger.error('Failed to publish payment confirmed event', error as Error, {
                orderId: order.id,
                paymentId
            });
        }
    }
}