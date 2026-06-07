import { Inject, Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS, unwrapKafkaPayload } from '@lebonplan/shared-kafka';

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
        const payload = unwrapKafkaPayload(event);
        // const message = context.getMessage();
        // const topic = context.getTopic();
        // const partition = context.getPartition();
        // const offset = message.offset;

        // Validation du payload d'entrée
        if (!payload || typeof payload !== 'object') {
            this.logger.error('Invalid payment confirmed event payload', new Error('Event payload is null or not an object'));
            throw new Error('Invalid event payload');
        }

        // Validation des champs strictement indispensables à la confirmation.
        // NB: transactionId/provider/paidAt sont uniquement informatifs (preuve de
        // paiement). On ne doit PAS bloquer la confirmation de la commande s'ils
        // manquent, sinon la commande reste "en attente" côté acheteur alors que
        // l'encaissement a bien été enregistré côté payments (divergence admin/acheteur).
        const requiredFields = ['paymentId', 'orderId', 'amount', 'buyerId'];
        const missingFields = requiredFields.filter(field => !payload[field]);

        if (missingFields.length > 0) {
            this.logger.error('Missing required fields in payment confirmed event', new Error(`Missing fields: ${missingFields.join(', ')}`));
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        // Valeurs de repli pour les champs informatifs absents.
        const safeTransactionId = payload.transactionId || payload.paymentId;
        const safeProvider = payload.provider || payload.paymentMethod || 'unknown';
        const safePaidAt = payload.paidAt || new Date().toISOString();

        // Validation du format orderId
        if (typeof payload.orderId !== 'string' || payload.orderId.trim() === '') {
            this.logger.error('Invalid orderId format in payment confirmed event', new Error('OrderId must be a non-empty string'));
            throw new Error('Invalid orderId format');
        }

        this.logger.info('Payment confirmed event received', {
            orderId: payload.orderId,
            paymentId: payload.paymentId,
            amount: payload.amount
        });

        try {
            // Log des données reçues pour debug
            this.logger.info('Event payload debug', {
                eventType: typeof event,
                eventKeys: event ? Object.keys(event) : null,
                orderId: payload?.orderId,
                orderIdType: typeof payload?.orderId,
                fullEvent: JSON.stringify(event)
            });

            // Créer la commande avec les données de vérification
            const paymentProof = {
                transactionId: safeTransactionId,
                amount: payload.amount,
                provider: safeProvider,
                paidAt: new Date(safePaidAt),
                metadata: payload.metadata
            };

            const command = new ConfirmPaymentCommand(
                payload.orderId.trim(), // S'assurer que l'orderId est nettoyé
                payload.paymentId,
                paymentProof
            );

            // Exécuter le use case avec retry simple
            const result = await this.executeWithRetry(
                () => this.confirmPaymentUseCase.execute(command, this.logger),
                payload
            );

            if (result.isFailure) {
                // IMPORTANT (anti poison pill) : un échec métier renvoyé en
                // Result.failure est NON REJOUABLE (commande introuvable, état
                // incompatible, données invalides). Relancer une exception ici
                // ferait redélivrer le message indéfiniment par Kafka, ce qui
                // crashe le consumer en boucle et bloque toute la partition
                // (donc TOUTES les commandes payées suivantes restent en attente).
                //
                // On ACQUITTE donc le message (return) après l'avoir loggé. Les
                // erreurs réellement transitoires (ex : DB indisponible) sont, elles,
                // propagées par le use case sous forme d'EXCEPTION et atterrissent
                // dans le catch ci-dessous pour être rejouées.
                this.logger.error(
                    'Payment confirmation not applicable — acknowledging message to avoid poison pill',
                    new Error(result.error),
                    {
                        paymentId: payload.paymentId,
                        orderId: payload.orderId,
                        transactionId: payload.transactionId,
                        reason: result.error,
                    },
                );

                // TODO: En production, router vers une DLQ pour analyse manuelle.
                return;
            }

            this.logger.info('Payment confirmed successfully', {
                orderId: payload.orderId,
                paymentId: payload.paymentId,
                escrowsCreated: result.value.escrowsCreated.length,
                totalAmount: result.value.totalAmount
            });

        } catch (error) {
            this.logger.error('Error in payment confirmed handler', error as Error, {
                orderId: payload.orderId,
                paymentId: payload.paymentId
            });
            throw error;
        }
    }

    @EventPattern(KAFKA_EVENTS['payments-service'].PAYMENT_FAILED)
    async handlePaymentFailed(
        @Payload() event: PaymentFailedEvent
    ): Promise<void> {
        const payload = unwrapKafkaPayload(event);
        // const message = context.getMessage();
        // const topic = context.getTopic();
        // const partition = context.getPartition();
        // const offset = message.offset;

        // Validation du payload d'entrée
        if (!payload || typeof payload !== 'object') {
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
        const missingFields = requiredFields.filter(field => !payload[field]);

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
            paymentId: payload.paymentId,
            orderId: payload.orderId,
            failureReason: payload.failureReason,
            provider: payload.provider
        });

        try {
            // 1. Récupérer la commande avec validation
            const order = await this.orderRepository.findById(payload.orderId.trim());

            if (!order) {
                this.logger.warn('Order not found for payment failure', {
                    orderId: payload.orderId,
                    paymentId: payload.paymentId
                });
                return;
            }

            // 2. Décider du traitement selon le type d'échec
            let updatedOrder = order;

            // Pour l'instant, on considère tous les échecs comme définitifs
            // TODO: Implémenter la logique de retry basée sur le type d'erreur
            this.logger.warn('Payment failure received, cancelling order', {
                orderId: payload.orderId,
                paymentId: payload.paymentId,
                reason: payload.failureReason
            });

            updatedOrder = order.cancel();
            await this.orderRepository.update(updatedOrder);

            // Événement de domaine léger pour déclencher un refetch frontend via notifications SSE.
            await this.kafkaProducer.sendEscrowPaymentFailed({
                orderId: updatedOrder.id,
                buyerId: updatedOrder.buyerId,
                paymentId: payload.paymentId,
                amount: payload.amount,
                provider: payload.provider,
                status: updatedOrder.status,
                failureReason: payload.failureReason,
                failedAt: payload.failedAt ?? new Date().toISOString()
            });

            // Notification utilisateur persistée (email/SMS/in-app) pour un échec définitif.
            await this.publishPaymentFailedNotification(payload, updatedOrder);

            this.logger.info('Payment failed event processed successfully', {
                orderId: payload.orderId,
                paymentId: payload.paymentId,
                newStatus: updatedOrder.status,
                notified: true
            });

        } catch (error) {
            this.logger.error('Unexpected error in payment failed event handler', error as Error, {
                paymentId: payload.paymentId,
                orderId: payload.orderId,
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
