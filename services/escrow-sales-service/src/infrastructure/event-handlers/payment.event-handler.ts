import { Inject, Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

import { ConfirmPaymentUseCase } from '../../application/use-cases/orders/commands/confirm-payment.usecase';
import { ConfirmPaymentCommand } from '../../application/use-cases/orders/commands/confirm-payment.command';
import { OrderRepository } from '../../application/ports/order.repository';
import { ORDER_REPOSITORY } from '../../application/common/injection-tokens';

interface PaymentConfirmedEvent {
    paymentId: string;
    orderId: string;
    amount: number;
    currency: string;
    paymentMethod: string;
    transactionId: string;
    provider: string;
    paidAt: string;
    buyerId: string;
    metadata?: any;
}

interface PaymentFailedEvent {
    paymentId: string;
    orderId: string;
    amount: number;
    currency: string;
    paymentMethod: string;
    transactionId: string;
    provider: string;
    failedAt: string;
    buyerId: string;
    failureReason: string;
    metadata?: any;
}

@Controller()
export class PaymentEventHandler {
    private readonly maxRetries = 3;
    private readonly retryDelayMs = 2000; // 2 secondes

    constructor(
        private readonly confirmPaymentUseCase: ConfirmPaymentUseCase,
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    @EventPattern(KAFKA_EVENTS['payments-service'].PAYMENT_COMPLETED)
    async handlePaymentConfirmed(
        @Payload() event: PaymentConfirmedEvent
    ): Promise<void> {
        // const message = context.getMessage();
        // const topic = context.getTopic();
        // const partition = context.getPartition();
        // const offset = message.offset;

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
                metadata: event.metadata
            };

            const command = new ConfirmPaymentCommand(
                event.orderId.trim(), // S'assurer que l'orderId est nettoyé
                event.paymentId,
                paymentProof
            );

            // Exécuter le use case avec retry simple
            const result = await this.executeWithRetry(
                () => this.confirmPaymentUseCase.execute(command, this.logger),
                event
            );

            if (result.isFailure) {
                this.logger.error('Payment confirmation failed after all retries', new Error(result.error), {
                    paymentId: event.paymentId,
                    orderId: event.orderId,
                    transactionId: event.transactionId,
                    maxRetries: this.maxRetries
                });

                // TODO: En production, envoyer vers DLQ pour analyse manuelle
                // await this.sendToDeadLetterQueue(event, result.error, context);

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

    @EventPattern(KAFKA_EVENTS['payments-service'].PAYMENT_FAILED)
    async handlePaymentFailed(
        @Payload() event: PaymentFailedEvent
    ): Promise<void> {
        // const message = context.getMessage();
        // const topic = context.getTopic();
        // const partition = context.getPartition();
        // const offset = message.offset;

        // Validation du payload d'entrée
        if (!event || typeof event !== 'object') {
            this.logger.error('Invalid payment failed event payload', new Error('Event payload is null or not an object'), {
                event,
                // topic,
                // partition,
                // offset
            });
            throw new Error('Invalid event payload');
        }

        // Validation des champs requis
        const requiredFields = ['paymentId', 'orderId', 'buyerId', 'amount', 'failureReason'];
        const missingFields = requiredFields.filter(field => !event[field]);

        if (missingFields.length > 0) {
            this.logger.error('Missing required fields in payment failed event', new Error(`Missing fields: ${missingFields.join(', ')}`), {
                event,
                missingFields,
                // topic,
                // partition,
                // offset
            });
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Payment failed event received from Payment Service', {
            paymentId: event.paymentId,
            orderId: event.orderId,
            failureReason: event.failureReason,
            provider: event.provider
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

            // Pour l'instant, on considère tous les échecs comme définitifs
            // TODO: Implémenter la logique de retry basée sur le type d'erreur
            this.logger.warn('Payment failure received, cancelling order', {
                orderId: event.orderId,
                paymentId: event.paymentId,
                reason: event.failureReason
            });

            updatedOrder = order.cancel();
            await this.orderRepository.update(updatedOrder);

            // Événement de domaine léger pour déclencher un refetch frontend via notifications SSE.
            await this.kafkaProducer.sendEscrowPaymentFailed({
                orderId: updatedOrder.id,
                buyerId: updatedOrder.buyerId,
                paymentId: event.paymentId,
                amount: event.amount,
                provider: event.provider,
                status: updatedOrder.status,
                failureReason: event.failureReason,
                failedAt: event.failedAt ?? new Date().toISOString()
            });

            // Notification utilisateur persistée (email/SMS/in-app) pour un échec définitif.
            await this.publishPaymentFailedNotification(event, updatedOrder);

            this.logger.info('Payment failed event processed successfully', {
                orderId: event.orderId,
                paymentId: event.paymentId,
                newStatus: updatedOrder.status,
                notified: true
            });

        } catch (error) {
            this.logger.error('Unexpected error in payment failed event handler', error as Error, {
                paymentId: event.paymentId,
                orderId: event.orderId,
                errorMessage: (error as Error).message,
                errorStack: (error as Error).stack
            });

            // En production, implémenter retry logic ou DLQ
            throw error; // Pour déclencher retry automatique de Kafka
        }
    }

    private async publishPaymentFailedNotification(
        event: PaymentFailedEvent,
        order: { status: string; buyerEmail?: string; buyerPhone?: string; isPaymentRequested?: boolean }
    ): Promise<void> {
        try {
            const payload = {
                orderId: event.orderId,
                buyerId: event.buyerId,
                paymentId: event.paymentId,
                orderStatus: order.status,
                failureReason: event.failureReason,
                provider: event.provider,
                buyerEmail: order.buyerEmail,
                buyerPhone: order.buyerPhone,
                amount: event.amount,
                amountInFCFA: event.amount / 100,
                failedAt: event.failedAt,
                canRetry: false // Pour l'instant, pas de retry
            };

            // Notifier le service de notification pour envoyer email/SMS à l'acheteur
            await this.kafkaProducer.sendNotification(payload);

            this.logger.info('Payment failed notification sent', {
                orderId: event.orderId,
                paymentId: event.paymentId,
                failureReason: event.failureReason
            });

        } catch (error) {
            this.logger.error('Failed to send payment failed notification', error as Error, {
                orderId: event.orderId,
                paymentId: event.paymentId
            });
            // Ne pas faire échouer le handler principal
        }
    }

    /**
     * Exécute une opération avec retry simple
     */
    private async executeWithRetry<T>(
        operation: () => Promise<T>,
        event: PaymentConfirmedEvent | PaymentFailedEvent
    ): Promise<T> {
        let lastError: Error;

        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                this.logger.debug('Executing payment confirmation attempt', {
                    attempt,
                    maxRetries: this.maxRetries,
                    orderId: event.orderId,
                    paymentId: event.paymentId
                });

                const result = await operation();
                return result;

            } catch (error) {
                lastError = error as Error;

                this.logger.warn('Payment confirmation attempt failed', {
                    attempt,
                    maxRetries: this.maxRetries,
                    orderId: event.orderId,
                    paymentId: event.paymentId,
                    errorMessage: lastError.message
                });

                // Si c'est la dernière tentative, ne pas attendre
                if (attempt < this.maxRetries) {
                    const delay = this.retryDelayMs * attempt; // Délai progressif
                    this.logger.info('Retrying payment confirmation', {
                        attempt: attempt + 1,
                        delayMs: delay,
                        orderId: event.orderId
                    });

                    await this.delay(delay);
                }
            }
        }

        // Toutes les tentatives ont échoué
        this.logger.error('All payment confirmation retries failed', lastError!, {
            maxRetries: this.maxRetries,
            orderId: event.orderId,
            paymentId: event.paymentId
        });

        throw lastError!;
    }

    /**
     * Délai asynchrone simple
     */
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
