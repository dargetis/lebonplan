import { Injectable, Inject, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { LoggerService } from '@lebonplan/shared-logging';
import { v4 as uuidv4 } from 'uuid';
import { firstValueFrom } from 'rxjs';
import { KafkaMessage, KafkaEventType, KAFKA_EVENTS } from './types';

@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
    private connectPromise?: Promise<void>;
    private isConnected = false;

    constructor(
        @Inject('KAFKA_DEFAULT_CLIENT') private readonly kafkaClient: ClientKafka,
        private readonly logger: LoggerService
    ) { }

    onModuleInit() {
        void this.ensureConnected().catch((error) => {
            this.logger.warn('Kafka Producer not ready during startup; HTTP server will continue booting', {
                errorMessage: error instanceof Error ? error.message : String(error),
            });
        });
    }

    async onModuleDestroy() {
        try {
            if (this.connectPromise) {
                await this.connectPromise.catch(() => undefined);
            }

            if (this.isConnected) {
                await this.kafkaClient.close();
                this.logger.info('Kafka Producer disconnected');
            }
        } finally {
            this.connectPromise = undefined;
            this.isConnected = false;
        }
    }

    /**
     * Generic emit method using NestJS standard pattern
     */
    async emit(pattern: KafkaEventType, payload: any, correlationId?: string): Promise<void> {
        await this.ensureConnected();

        const messageId = uuidv4();
        const finalCorrelationId = correlationId || this.logger.getCorrelationId();

        const kafkaMessage: KafkaMessage = {
            id: messageId,
            correlationId: finalCorrelationId,
            eventType: pattern,
            timestamp: new Date().toISOString(),
            source: process.env.KAFKA_CLIENT_ID || 'unknown-service',
            payload,
            metadata: {
                version: '1.0.0'
            }
        };

        try {
            // Use NestJS emit pattern - this automatically serializes and sends
            await firstValueFrom(this.kafkaClient.emit(pattern, kafkaMessage));

            this.logger.logKafkaEvent(`Event emitted: ${pattern}`, pattern, kafkaMessage);
        } catch (error) {
            this.logger.error(`Failed to emit Kafka event: ${pattern}`, error as Error, {
                eventType: pattern,
                messageId,
                correlationId: finalCorrelationId
            });
            throw error;
        }
    }

    private async ensureConnected(): Promise<void> {
        if (this.isConnected) {
            return;
        }

        if (!this.connectPromise) {
            this.connectPromise = this.kafkaClient
                .connect()
                .then(() => {
                    this.isConnected = true;
                    this.logger.info('Kafka Producer connected successfully');
                })
                .catch((error) => {
                    this.connectPromise = undefined;
                    this.isConnected = false;
                    throw error;
                });
        }

        await this.connectPromise;
    }

    // Convenience methods for your specific domain events
    async sendNotification(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['notifications-service'].NOTIFICATION_SEND, payload, correlationId);
    }

    async sendNegotiationStarted(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].NEGOTIATION_STARTED, payload, correlationId);
    }

    async sendNegotiationMessageSent(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].NEGOTIATION_MESSAGE_SENT, payload, correlationId);
    }

    async sendNegotiationAccepted(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].NEGOTIATION_ACCEPTED, payload, correlationId);
    }

    async sendNegotiationRejected(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].NEGOTIATION_REJECTED, payload, correlationId);
    }

    async sendConversationStarted(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].CONVERSATION_STARTED, payload, correlationId);
    }

    async sendConversationMessageSent(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].CONVERSATION_MESSAGE_SENT, payload, correlationId);
    }

    async sendConversationArchived(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].CONVERSATION_ARCHIVED, payload, correlationId);
    }

    async sendCouponGenerated(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].COUPON_GENERATED, payload, correlationId);
    }

    async sendCouponUsed(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].COUPON_USED, payload, correlationId);
    }

    async sendCouponUpdated(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].COUPON_UPDATED, payload, correlationId);
    }

    async sendCartItemAdded(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].CART_ITEM_ADDED, payload, correlationId);
    }

    async sendCartItemRemoved(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].CART_ITEM_REMOVED, payload, correlationId);
    }

    async sendOrderCreated(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ORDER_CREATED, payload, correlationId);
    }

    async sendEscrowFundsLocked(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED, payload, correlationId);
    }

    async sendEscrowUnderReview(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_UNDER_REVIEW, payload, correlationId);
    }

    async sendEscrowReadyForSettlement(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_READY_FOR_SETTLEMENT, payload, correlationId);
    }

    async sendEscrowSettlementInProgress(payload: any, correlationId?: string): Promise<void> {
        await this.emit(
            KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLEMENT_IN_PROGRESS,
            payload,
            correlationId
        );
    }

    async sendEscrowSettled(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLED, payload, correlationId);
    }

    async sendPaymentInitiated(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['payments-service'].PAYMENT_INITIATED, payload, correlationId);
    }

    async sendPaymentCompleted(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['payments-service'].PAYMENT_COMPLETED, payload, correlationId);
    }

    async sendPaymentFailed(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['payments-service'].PAYMENT_FAILED, payload, correlationId);
    }

    // ✅ AJOUTÉ : Méthodes pour les événements escrow
    async sendEscrowPaymentCompleted(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].PAYMENT_COMPLETED, payload, correlationId);
    }

    async sendEscrowPaymentFailed(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].PAYMENT_FAILED, payload, correlationId);
    }

    async sendPackageGenerated(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['logistics-service'].PACKAGE_GENERATED, payload, correlationId);
    }

    async sendPackageDelivered(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED, payload, correlationId);
    }

    async sendUserRegistered(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['users-service'].USER_REGISTERED, payload, correlationId);
    }

    async sendUserVerified(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['users-service'].USER_VERIFIED, payload, correlationId);
    }

    async sendAnnouncementPublished(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_PUBLISHED, payload, correlationId);
    }

    async sendAnnouncementSold(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_SOLD, payload, correlationId);
    }

    async sendEscrowDisputeOpened(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_OPENED, payload, correlationId);
    }

    async sendEscrowDisputeResolved(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_RESOLVED, payload, correlationId);
    }

    async sendEscrowDisputeModeratorRequested(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_MODERATOR_REQUESTED, payload, correlationId);
    }

    async sendEscrowDisputeClosedByAgreement(payload: any, correlationId?: string): Promise<void> {
        await this.emit(KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_CLOSED_BY_AGREEMENT, payload, correlationId);
    }
}
