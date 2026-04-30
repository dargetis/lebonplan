import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaMessage } from '@lebonplan/shared-kafka';
import { NotificationsService } from '../notifications.service';
import { EmailNotificationService } from '../email-notification.service';
import { SMSNotificationService } from '../sms-notification.service';
import { RealtimeNotificationsService } from '../realtime-notifications.service';
import { UsersKafkaService } from '../services/users.kafka.service';

@Controller()
export class NotificationEventHandler {
  private readonly logger = new Logger(NotificationEventHandler.name);
  constructor(
    private notificationsService: NotificationsService,
    private realtimeNotificationsService: RealtimeNotificationsService,
    private emailService: EmailNotificationService,
    private smsService: SMSNotificationService,
    private usersKafkaService: UsersKafkaService,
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

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_MODERATOR_REQUESTED)
  async handleDisputeModeratorRequested(@Payload() message: KafkaMessage) {
    const { disputeId, escrowId, orderId, buyerId, sellerId, requestedBy, moderatorRequestedAt } = message.payload;

    this.logger.log(`Dispute moderator requested: disputeId=${disputeId}, escrowId=${escrowId}`);

    try {
      // 1. Notifier tous les admins
      const admins = await this.usersKafkaService.getAdminContacts();
      for (const admin of admins) {
        const emailNotif = await this.emailService.createEmailNotification(
          admin.id,
          admin.email,
          `[LeBonPlan] Modérateur demandé — litige ${disputeId}`,
          'dispute-moderator-requested-admin',
          {
            adminUsername: admin.username,
            disputeId,
            escrowId,
            orderId,
            buyerId,
            sellerId,
            requestedBy,
            moderatorRequestedAt
          }
        );
        await this.emailService.sendEmail(emailNotif.id);
      }

      // 2. Notifier l'acheteur
      const buyer = await this.usersKafkaService.getUserContact(buyerId);
      if (buyer) {
        const buyerNotif = await this.emailService.createEmailNotification(
          buyer.id,
          buyer.email,
          '[LeBonPlan] Votre demande de modérateur a bien été transmise',
          'dispute-moderator-requested-buyer',
          {
            username: buyer.username,
            disputeId,
            orderId,
            moderatorRequestedAt
          }
        );
        await this.emailService.sendEmail(buyerNotif.id);
        await this.notificationsService.createNotification(buyer.id, 'Votre demande de modérateur a été transmise');
      }

      // 3. Notifier le vendeur
      const seller = await this.usersKafkaService.getUserContact(sellerId);
      if (seller) {
        const sellerNotif = await this.emailService.createEmailNotification(
          seller.id,
          seller.email,
          '[LeBonPlan] Un modérateur a été demandé pour un de vos litiges',
          'dispute-moderator-requested-seller',
          {
            username: seller.username,
            disputeId,
            orderId,
            moderatorRequestedAt
          }
        );
        await this.emailService.sendEmail(sellerNotif.id);
        await this.notificationsService.createNotification(seller.id, 'Un modérateur a été demandé pour votre litige');
      }

      // 4. Notification temps-réel aux deux parties
      this.realtimeNotificationsService.publishToUsers([buyerId, sellerId], {
        type: 'dispute.moderator.requested',
        disputeId,
        escrowId,
        orderId
      });
    } catch (error) {
      this.logger.error(`Error handling dispute moderator requested for disputeId=${disputeId}`, error);
    }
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
