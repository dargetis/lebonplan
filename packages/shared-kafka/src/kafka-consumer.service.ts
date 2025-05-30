import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaConfig, KafkaMessage, KafkaEventHandler, KafkaTopics } from './types';

@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
    private kafka: Kafka;
    private consumer: Consumer;
    private eventHandlers: Map<string, KafkaEventHandler['handler']> = new Map();

    constructor(
        private readonly config: KafkaConfig,
        private readonly logger: LoggerService
    ) {
        this.kafka = new Kafka({
            clientId: this.config.clientId,
            brokers: this.config.brokers,
            retry: this.config.retry || {
                retries: 5,
                initialRetryTime: 100,
                maxRetryTime: 30000
            },
            // Configuration optimisée pour Docker sur Windows
            connectionTimeout: 3000,
            authenticationTimeout: 1000,
            reauthenticationThreshold: 10000,
            requestTimeout: 25000
        });

        this.consumer = this.kafka.consumer({
            groupId: this.config.groupId,
            // Configuration consumer optimisée
            sessionTimeout: 25000,
            rebalanceTimeout: 60000,
            heartbeatInterval: 3000
        });
    }

    async onModuleInit(): Promise<void> {
        try {
            await this.consumer.connect();
            this.logger.info('Kafka Consumer connected successfully', {
                clientId: this.config.clientId,
                groupId: this.config.groupId,
                brokers: this.config.brokers
            });
        } catch (error) {
            this.logger.error('Failed to connect Kafka Consumer', error as Error);
            throw error;
        }
    }

    async onModuleDestroy(): Promise<void> {
        try {
            await this.consumer.disconnect();
            this.logger.info('Kafka Consumer disconnected');
        } catch (error) {
            this.logger.error('Error disconnecting Kafka Consumer', error as Error);
        }
    }

    registerHandler(eventType: string, handler: KafkaEventHandler['handler']): void {
        this.eventHandlers.set(eventType, handler);
        this.logger.info(`Registered Kafka event handler for: ${eventType}`);
    }

    async subscribeToTopics(topics: KafkaTopics[]): Promise<void> {
        try {
            for (const topic of topics) {
                await this.consumer.subscribe({ topic });
                this.logger.info(`Subscribed to Kafka topic: ${topic}`);
            }

            await this.consumer.run({
                eachMessage: this.handleMessage.bind(this)
            });

            this.logger.info('Kafka Consumer started processing messages');
        } catch (error) {
            this.logger.error('Failed to subscribe to Kafka topics', error as Error, { topics });
            throw error;
        }
    }

    private async handleMessage({ topic, partition, message }: EachMessagePayload): Promise<void> {
        try {
            if (!message.value) {
                this.logger.warn('Received empty Kafka message', { topic, partition });
                return;
            }

            const kafkaMessage: KafkaMessage = JSON.parse(message.value.toString());
            const correlationId = kafkaMessage.correlationId;

            // Définir le contexte de logging avec le correlationId du message
            this.logger.setCorrelationId(correlationId);

            this.logger.logKafkaEvent(`Message received: ${kafkaMessage.eventType}`, topic, kafkaMessage);

            // Trouver le handler approprié
            const handler = this.eventHandlers.get(kafkaMessage.eventType);

            if (!handler) {
                this.logger.warn(`No handler found for event type: ${kafkaMessage.eventType}`, {
                    topic,
                    eventType: kafkaMessage.eventType,
                    messageId: kafkaMessage.id
                });
                return;
            }

            // Exécuter le handler
            const startTime = Date.now();
            await handler(kafkaMessage);
            const duration = Date.now() - startTime;

            this.logger.info(`Kafka message processed successfully`, {
                eventType: kafkaMessage.eventType,
                messageId: kafkaMessage.id,
                duration,
                topic
            });

        } catch (error) {
            this.logger.error('Error processing Kafka message', error as Error, {
                topic,
                partition,
                offset: message.offset
            });

            // Ici on pourrait implémenter une logique de retry ou dead letter queue
            // Pour l'instant on laisse Kafka gérer les retries automatiques
            throw error;
        }
    }

    // Méthodes utilitaires pour enregistrer des handlers spécifiques

    // --- NOTIFICATIONS ---
    onNotificationSend(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('notification.send', handler);
    }

    // --- ESCROW SALES ---
    onNegotiationStarted(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('negotiation.started', handler);
    }

    onNegotiationMessageSent(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('negotiation.message.sent', handler);
    }

    onNegotiationAccepted(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('negotiation.accepted', handler);
    }

    onNegotiationRejected(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('negotiation.rejected', handler);
    }

    onCouponGenerated(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('coupon.generated', handler);
    }

    onCouponUsed(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('coupon.used', handler);
    }

    onCartItemAdded(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('cart.item.added', handler);
    }

    onOrderCreated(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('order.created', handler);
    }

    onEscrowFundsLocked(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('escrow.funds.locked', handler);
    }

    onEscrowFundsReleased(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('escrow.funds.released', handler);
    }

    // --- PAYMENTS ---
    onPaymentInitiated(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('payment.initiated', handler);
    }

    onPaymentCompleted(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('payment.completed', handler);
    }

    onPaymentFailed(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('payment.failed', handler);
    }

    // --- LOGISTICS ---
    onPackageGenerated(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('logistics.package.generated', handler);
    }

    onPackageDeposited(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('logistics.package.deposited', handler);
    }

    onPackageInTransit(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('logistics.package.in_transit', handler);
    }

    onPackageDelivered(handler: (message: KafkaMessage) => Promise<void>): void {
        this.registerHandler('logistics.package.delivered', handler);
    }
}