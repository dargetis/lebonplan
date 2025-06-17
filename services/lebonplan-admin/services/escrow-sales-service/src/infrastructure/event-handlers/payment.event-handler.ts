import { Injectable, Inject, Controller } from '@nestjs/common';
import { EventPattern, Payload, Ctx, KafkaContext } from '@nestjs/microservices';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';

import { ConfirmPaymentUseCase } from '../../application/use-cases/orders/commands/confirm-payment.usecase';
import { ConfirmPaymentCommand } from '../../application/use-cases/orders/commands/confirm-payment.command';
import { OrderRepository } from '../../application/ports/order.repository';
import { ORDER_REPOSITORY } from '../../application/common/injection-tokens';

interface PaymentConfirmedEvent {
    paymentId: string;
    paymentRequestId: string;
    orderId: string;
    amount: number;
    transactionId: string;
    provider: string;
    paidAt: string;
    buyerId: string;
    metadata?: any;
}

interface PaymentFailedEvent {
    paymentId: string;
    paymentRequestId: string;
    orderId: string;
    buyerId: string;
    amount: number;
    provider: string;
    failureReason: string;
    failureCode: string;
    failedAt: string;
    retryable: boolean;
    retryCount?: number;
    metadata?: any;
}

@Controller()
export class PaymentEventHandler {
    constructor(
        private readonly confirmPaymentUseCase: ConfirmPaymentUseCase,
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    @EventPattern('payment.confirmed')
    async handlePaymentConfirmed(
        @Payload() event: PaymentConfirmedEvent,
        @Ctx() context: KafkaContext
    ): Promise<void> {
        const message = context.getMessage();
        const topic = context.getTopic();
        const partition = context.getPartition();
        const offset = message.offset;

        // Validation du payload d'entrée
        if (!event || typeof event !== 'object') {
            this.logger.error('Invalid payment confirmed event payload', new Error('Event payload is null or not an object'));
            throw new Error('Invalid event payload');
        }

        // Validation des champs requis
        const requiredFields = ['paymentId', 'orderId', 'amount', 'transactionId', 'provider', 'paidAt', 'buyerId'];
        const missingFields = requiredFields.filter(field => !event[field]);

        if (missingFields.length > 0) {
            this.logger.error('Missing required fields in payment confirmed event', new Error(`Missing fields: ${missingFields.join(', ')}`));
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        // Validation du format orderId
        if (typeof event.orderId !== 'string' || event.orderId.trim() === '') {
            this.logger.error('Invalid orderId format in payment confirmed event', new Error('OrderId must be a non-empty string'));
            throw new Error('Invalid orderId format');
        }

        this.logger.info('Payment confirmed event received', {
            orderId: event.orderId,
            paymentId: event.paymentId,
            amount: event.amount
        });

        try {
            // Log des données reçues pour debug
            this.logger.info('Event payload debug', {
                eventType: typeof event,
                eventKeys: event ? Object.keys(event) : null,
                orderId: event?.orderId,
                orderIdType: typeof event?.orderId,
                fullEvent: JSON.stringify(event)
            });

            // Créer la commande avec les données de vérification
            const paymentProof = {
                transactionId: event.transactionId,
                amount: event.amount,
                provider: event.provider,
                paidAt: new Date(event.paidAt),
                paymentRequestId: event.paymentRequestId,
                metadata: event.metadata
            };

            const command = new ConfirmPaymentCommand(
                event.orderId.trim(), // S'assurer que l'orderId est nettoyé
                event.paymentId,
                paymentProof
            );

            // Exécuter le use case
            const result = await this.confirmPaymentUseCase.execute(command, this.logger);

            if (result.isFailure) {
                this.logger.error('Failed to confirm payment via event handler', new Error(result.error), {
                    paymentId: event.paymentId,
                    orderId: event.orderId,
                    error: new Error(result.error),
                    transactionId: event.transactionId
                });

                // TODO: En production, republier vers DLQ ou déclencher alerte
                throw new Error(`Payment confirmation failed: ${result.error}`);
            }

            this.logger.info('Payment confirmed successfully', {
                orderId: event.orderId,
                paymentId: event.paymentId,
                escrowsCreated: result.value.escrowsCreated.length,
                totalAmount: result.value.totalAmount
            });

        } catch (error) {
            this.logger.error('Error in payment confirmed handler', error as Error, {
                orderId: event.orderId,
                paymentId: event.paymentId
            });
            throw error;
        }
    }

    @EventPattern('payment.failed')
    async handlePaymentFailed(
        @Payload() event: PaymentFailedEvent,
        @Ctx() context: KafkaContext
    ): Promise<void> {
        const message = context.getMessage();
        const topic = context.getTopic();
        const partition = context.getPartition();
        const offset = message.offset;

        // Validation du payload d'entrée
        if (!event || typeof event !== 'object') {
            this.logger.error('Invalid payment failed event payload', new Error('Event payload is null or not an object'), {
                event,
                topic,
                partition,
                offset
            });
            throw new Error('Invalid event payload');
        }

        // Validation des champs requis
        const requiredFields = ['paymentId', 'orderId', 'buyerId', 'amount', 'failureReason', 'failureCode'];
        const missingFields = requiredFields.filter(field => !event[field]);

        if (missingFields.length > 0) {
            this.logger.error('Missing required fields in payment failed event', new Error(`Missing fields: ${missingFields.join(', ')}`), {
                event,
                missingFields,
                topic,
                partition,
                offset
            });
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Payment failed event received from Payment Service', {
            paymentId: event.paymentId,
            paymentRequestId: event.paymentRequestId,
            orderId: event.orderId,
            failureReason: event.failureReason,
            failureCode: event.failureCode,
            retryable: event.retryable,
            retryCount: event.retryCount || 0,
            provider: event.provider,
            topic,
            partition,
            offset
        });

        try {
            // 1. Récupérer la commande avec validation
            const order = await this.orderRepository.findById(event.orderId.trim());

            if (!order) {
                this.logger.warn('Order not found for payment failure', {
                    orderId: event.orderId,
                    paymentId: event.paymentId
                });
                return;
            }

            // 2. Décider du traitement selon le type d'échec
            let updatedOrder = order;
            let shouldNotifyUser = true;

            if (event.retryable && (event.retryCount || 0) < 3) {
                // Échec temporaire: garder en PAYMENT_REQUESTED pour retry
                this.logger.info('Payment failure is retryable, keeping order in payment requested state', {
                    orderId: event.orderId,
                    paymentId: event.paymentId,
                    reason: event.failureReason,
                    retryCount: event.retryCount || 0
                });

                // Pas de changement de statut - l'utilisateur peut re-essayer
                // Notification légère pour l'informer
                shouldNotifyUser = false; // Pas de notification immédiate sur retry

            } else {
                // Échec définitif: annuler la commande
                this.logger.warn('Payment failure is not retryable or max retries reached, cancelling order', {
                    orderId: event.orderId,
                    paymentId: event.paymentId,
                    reason: event.failureReason,
                    retryCount: event.retryCount || 0,
                    maxRetriesReached: (event.retryCount || 0) >= 3
                });

                updatedOrder = order.cancel();
                await this.orderRepository.update(updatedOrder);
                shouldNotifyUser = true; // Notification importante
            }

            // 3. Publier événement de notification si nécessaire
            if (shouldNotifyUser) {
                await this.publishPaymentFailedNotification(event, updatedOrder);
            }

            this.logger.info('Payment failed event processed successfully', {
                orderId: event.orderId,
                paymentId: event.paymentId,
                newStatus: updatedOrder.status,
                retryable: event.retryable,
                notified: shouldNotifyUser
            });

        } catch (error) {
            this.logger.error('Unexpected error in payment failed event handler', error as Error, {
                paymentId: event.paymentId,
                orderId: event.orderId,
                errorMessage: error.message,
                errorStack: error.stack,
                topic,
                partition,
                offset
            });

            // En production, implémenter retry logic ou DLQ
            throw error; // Pour déclencher retry automatique de Kafka
        }
    }

    private async publishPaymentFailedNotification(
        event: PaymentFailedEvent,
        order: any
    ): Promise<void> {
        try {
            const payload = {
                orderId: event.orderId,
                buyerId: event.buyerId,
                paymentId: event.paymentId,
                paymentRequestId: event.paymentRequestId,
                orderStatus: order.status,
                failureReason: event.failureReason,
                failureCode: event.failureCode,
                retryable: event.retryable,
                retryCount: event.retryCount || 0,
                provider: event.provider,
                buyerEmail: order.buyerEmail,
                buyerPhone: order.buyerPhone,
                amount: event.amount,
                amountInFCFA: event.amount / 100,
                failedAt: event.failedAt,
                canRetry: event.retryable && order.isPaymentRequested
            };

            // Notifier le service de notification pour envoyer email/SMS à l'acheteur
            await this.kafkaProducer.sendNotification(payload);

            this.logger.info('Payment failed notification sent', {
                orderId: event.orderId,
                paymentId: event.paymentId,
                retryable: event.retryable,
                failureCode: event.failureCode
            });

        } catch (error) {
            this.logger.error('Failed to send payment failed notification', error as Error, {
                orderId: event.orderId,
                paymentId: event.paymentId
            });
            // Ne pas faire échouer le handler principal
        }
    }
}