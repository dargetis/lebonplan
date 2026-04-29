import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaMessage } from '@lebonplan/shared-kafka';
import { NotificationsService } from '../notifications.service';
import { EmailNotificationService } from '../email-notification.service';
import { SMSNotificationService } from '../sms-notification.service';
import { RealtimeNotificationsService } from '../realtime-notifications.service';

@Controller()
export class NotificationEventHandler {
  private readonly logger = new Logger(NotificationEventHandler.name);
  constructor(
    private notificationsService: NotificationsService,
    private realtimeNotificationsService: RealtimeNotificationsService,
    private emailService: EmailNotificationService,
    private smsService: SMSNotificationService,
  ) { }

  @EventPattern(KAFKA_EVENTS['notifications-service'].NOTIFICATION_SEND)
  async handleNotificationSend(@Payload() message: KafkaMessage) {
    const event = {
      type: message.payload.notificationType,
      action: message.payload.action, // ✅ AJOUTÉ : action pour identifier le type d'email
      data: {
        userId: message.payload.userId,
        email: message.payload.email,
        subject: message.payload.subject,
        templateName: message.payload.templateName,
        variables: message.payload.variables,
        phoneNumber: message.payload.phoneNumber,
        message: message.payload.message
      }
    };

    this.logger.log(
      `Received notifications Kafka event ${event.type}${event.action ? ` (${event.action})` : ''}`,
    );

    if (event.type === 'EMAIL') {
      // event should contain: { userId, templateName, variables }
      const emailNotif = await this.emailService.createEmailNotification(
        event.data.userId,
        event.data.email,
        event.data.subject,
        event.data.templateName,
        event.data.variables,
      );
      await this.notificationsService.createNotification(
        event.data.userId,
        event.data.subject || event.data.message || 'Nouvelle notification',
      );
      await this.emailService.sendEmail(emailNotif.id);
    } else if (event.type === 'SMS') {
      // event should contain: { userId, phoneNumber, message }
      const smsNotif = await this.smsService.createSMSNotification(
        event.data.userId,
        event.data.phoneNumber,
        event.data.message,
      );
      await this.smsService.sendSMS(smsNotif.id);
    } else if (event.type === 'GENERIC') {
      // event should contain: { userId, message }
      await this.notificationsService.createNotification(
        event.data.userId,
        event.data.message,
      );
    }
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].CONVERSATION_MESSAGE_SENT)
  async handleConversationMessageSent(@Payload() message: KafkaMessage) {
    this.logger.log(
      `Received escrow Kafka event ${KAFKA_EVENTS['escrow-sales-service'].CONVERSATION_MESSAGE_SENT} for conversation ${message.payload.conversationId}`,
    );

    this.realtimeNotificationsService.publishToUsers(
      [message.payload.senderId, message.payload.receiverId],
      {
        type: 'message.sent',
        conversationId: message.payload.conversationId,
        negotiationId: message.payload.negotiationId,
        messageId: message.payload.messageId,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].COUPON_GENERATED)
  async handleCouponGenerated(@Payload() message: KafkaMessage) {
    this.logger.log(
      `Received escrow Kafka event ${KAFKA_EVENTS['escrow-sales-service'].COUPON_GENERATED} for negotiation ${message.payload.negotiationId}`,
    );

    this.realtimeNotificationsService.publishToUsers(
      [message.payload.sellerId, message.payload.buyerId],
      {
        type: 'coupon.created',
        conversationId: message.payload.conversationId,
        negotiationId: message.payload.negotiationId,
        couponId: message.payload.couponId,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].COUPON_UPDATED)
  async handleCouponUpdated(@Payload() message: KafkaMessage) {
    this.logger.log(
      `Received escrow Kafka event ${KAFKA_EVENTS['escrow-sales-service'].COUPON_UPDATED} for negotiation ${message.payload.negotiationId}`,
    );

    this.realtimeNotificationsService.publishToUsers(
      [message.payload.sellerId, message.payload.buyerId],
      {
        type: 'coupon.updated',
        conversationId: message.payload.conversationId,
        negotiationId: message.payload.negotiationId,
        couponId: message.payload.couponId,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].PAYMENT_COMPLETED)
  async handleEscrowPaymentCompleted(@Payload() message: KafkaMessage) {
    this.logger.log(
      `Received escrow Kafka event ${KAFKA_EVENTS['escrow-sales-service'].PAYMENT_COMPLETED} for order ${message.payload.orderId}`,
    );

    this.realtimeNotificationsService.publishToUsers([message.payload.buyerId], {
      type: 'order.updated',
      orderId: message.payload.orderId,
      paymentId: message.payload.paymentId,
      orderStatus: message.payload.status,
    });
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].PAYMENT_FAILED)
  async handleEscrowPaymentFailed(@Payload() message: KafkaMessage) {
    this.logger.log(
      `Received escrow Kafka event ${KAFKA_EVENTS['escrow-sales-service'].PAYMENT_FAILED} for order ${message.payload.orderId}`,
    );

    this.realtimeNotificationsService.publishToUsers([message.payload.buyerId], {
      type: 'order.updated',
      orderId: message.payload.orderId,
      paymentId: message.payload.paymentId,
      orderStatus: message.payload.status,
    });
  }
}
