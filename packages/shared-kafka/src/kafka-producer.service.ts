import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Kafka, Producer } from 'kafkajs';
import { v4 as uuidv4 } from 'uuid';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaConfig, KafkaMessage, KafkaTopics } from './types';

@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
    private kafka: Kafka;
    private producer: Producer;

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

        this.producer = this.kafka.producer({
            // Configuration producer optimisée
            maxInFlightRequests: 1,
            idempotent: false,
            transactionTimeout: 30000
        });
    }

    async onModuleInit(): Promise<void> {
        try {
            await this.producer.connect();
            this.logger.info('Kafka Producer connected successfully', {
                clientId: this.config.clientId,
                brokers: this.config.brokers
            });
        } catch (error) {
            this.logger.error('Failed to connect Kafka Producer', error as Error);
            throw error;
        }
    }

    async onModuleDestroy(): Promise<void> {
        try {
            await this.producer.disconnect();
            this.logger.info('Kafka Producer disconnected');
        } catch (error) {
            this.logger.error('Error disconnecting Kafka Producer', error as Error);
        }
    }

    async sendMessage(
        topic: KafkaTopics,
        eventType: string,
        payload: any,
        key?: string,
        correlationId?: string
    ): Promise<void> {
        const messageId = uuidv4();
        const finalCorrelationId = correlationId || this.logger.getCorrelationId();

        const kafkaMessage: KafkaMessage = {
            id: messageId,
            correlationId: finalCorrelationId,
            eventType,
            timestamp: new Date().toISOString(),
            source: this.config.clientId,
            payload,
            metadata: {
                version: '1.0.0'
            }
        };

        try {
            await this.producer.send({
                topic,
                messages: [
                    {
                        key: key || messageId,
                        value: JSON.stringify(kafkaMessage),
                        headers: {
                            correlationId: finalCorrelationId,
                            eventType,
                            source: this.config.clientId
                        }
                    }
                ]
            });

            this.logger.logKafkaEvent(`Message sent: ${eventType}`, topic, kafkaMessage);
        } catch (error) {
            this.logger.error(`Failed to send Kafka message to ${topic}`, error as Error, {
                eventType,
                messageId,
                correlationId: finalCorrelationId
            });
            throw error;
        }
    }

    // Méthodes spécialisées pour chaque domaine

    // --- NOTIFICATIONS ---
    async sendNotificationEvent(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.NOTIFICATION_SEND,
            'notification.send',
            payload,
            undefined,
            correlationId
        );
    }

    // --- ESCROW SALES ---
    async sendNegotiationStarted(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.NEGOTIATION_STARTED,
            'negotiation.started',
            payload,
            payload.negotiationId,
            correlationId
        );
    }

    async sendNegotiationMessageSent(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.NEGOTIATION_MESSAGE_SENT,
            'negotiation.message.sent',
            payload,
            payload.negotiationId,
            correlationId
        );
    }

    async sendNegotiationAccepted(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.NEGOTIATION_ACCEPTED,
            'negotiation.accepted',
            payload,
            payload.negotiationId,
            correlationId
        );
    }

    async sendNegotiationRejected(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.NEGOTIATION_REJECTED,
            'negotiation.rejected',
            payload,
            payload.negotiationId,
            correlationId
        );
    }

    async sendCouponGenerated(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.COUPON_GENERATED,
            'coupon.generated',
            payload,
            payload.couponId,
            correlationId
        );
    }

    async sendCouponUsed(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.COUPON_USED,
            'coupon.used',
            payload,
            payload.couponId,
            correlationId
        );
    }

    async sendCartItemAdded(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.CART_ITEM_ADDED,
            'cart.item.added',
            payload,
            payload.cartId,
            correlationId
        );
    }

    async sendOrderCreated(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.ORDER_CREATED,
            'order.created',
            payload,
            payload.orderId,
            correlationId
        );
    }

    async sendEscrowFundsLocked(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.ESCROW_FUNDS_LOCKED,
            'escrow.funds.locked',
            payload,
            payload.orderId,
            correlationId
        );
    }

    async sendEscrowFundsReleased(payload: any, correlationId?: string): Promise<void> {
        await this.sendMessage(
            KafkaTopics.ESCROW_FUNDS_RELEASED,
            'escrow.funds.released',
            payload,
            payload.orderId,
            correlationId
        );
    }
}