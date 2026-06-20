import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaMessage, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
import { NotificationsService } from '../notifications.service';
import { EmailNotificationService } from '../email-notification.service';
import { SMSNotificationService } from '../sms-notification.service';
import { RealtimeNotificationsService } from '../realtime-notifications.service';
import { UsersKafkaService } from '../services/users.kafka.service';
import {
  buildBuyerPaymentConfirmedMessage,
  buildConversationNotificationMessage,
  buildCouponCreatedNotificationMessage,
  buildNegotiationStartedNotificationMessage,
  buildCouponUpdatedNotificationMessage,
  buildSellerPaymentReceivedMessage,
  buildSellerSettlementReleasedAfterReviewMessage,
  buildSellerSettlementStartedMessage,
  quoteTitle,
  summarizeItemNames,
} from '../notification-copy';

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

  private resolveAmountInFcfa(payload: Record<string, any>): number {
    if (typeof payload.amountInFCFA === 'number' && Number.isFinite(payload.amountInFCFA)) {
      return payload.amountInFCFA;
    }

    if (typeof payload.amount === 'number' && Number.isFinite(payload.amount)) {
      return payload.amount / 100;
    }

    return 0;
  }

  private formatDateTime(value?: string | Date | null): string | null {
    if (!value) {
      return null;
    }

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  private async sendTemplatedEmailToUser(params: {
    userId: string | number;
    subject: string;
    templateName: string;
    variables: Record<string, unknown>;
  }): Promise<void> {
    const user = await this.usersKafkaService.getUserContact(params.userId);
    if (!user) {
      return;
    }

    const emailNotif = await this.emailService.createEmailNotification(
      user.id,
      user.email,
      params.subject,
      params.templateName,
      {
        username: user.username,
        ...params.variables,
      },
    );

    await this.emailService.sendEmail(emailNotif.id);
  }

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

    const receiverRole =
      String(message.payload.receiverId) === String(message.payload.sellerId)
        ? 'SELLER'
        : 'BUYER';

    await this.notificationsService.createNotification(
      Number(message.payload.receiverId),
      buildConversationNotificationMessage({
        announcementTitle: message.payload.announcementTitle,
        receiverRole,
      }),
    );

    await this.sendTemplatedEmailToUser({
      userId: message.payload.receiverId,
      subject:
        receiverRole === 'SELLER'
          ? 'Nouveau message concernant votre annonce'
          : 'Le vendeur a répondu à votre message',
      templateName:
        receiverRole === 'SELLER'
          ? 'conversation-new-message-seller'
          : 'conversation-reply-buyer',
      variables: {
        announcementTitle: quoteTitle(message.payload.announcementTitle),
      },
    });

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

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].NEGOTIATION_STARTED)
  async handleNegotiationStarted(@Payload() message: KafkaMessage) {
    this.logger.log(
      `Received escrow Kafka event ${KAFKA_EVENTS['escrow-sales-service'].NEGOTIATION_STARTED} for negotiation ${message.payload.negotiationId}`,
    );

    await this.notificationsService.createNotification(
      Number(message.payload.sellerId),
      buildNegotiationStartedNotificationMessage({
        announcementTitle: message.payload.announceTitle,
        proposedPriceInFCFA: message.payload.proposedPriceInFCFA,
      }),
    );

    await this.sendTemplatedEmailToUser({
      userId: message.payload.sellerId,
      subject: 'Nouvelle offre reçue',
      templateName: 'negotiation-started-seller',
      variables: {
        announcementTitle: quoteTitle(message.payload.announceTitle),
        proposedPriceLabel:
          typeof message.payload.proposedPriceInFCFA === 'number'
            ? `${Number(message.payload.proposedPriceInFCFA).toLocaleString('fr-FR')} FCFA`
            : null,
      },
    });

    this.realtimeNotificationsService.publishToUsers(
      [message.payload.sellerId, message.payload.buyerId],
      {
        type: 'negotiation.started',
        conversationId: message.payload.conversationId,
        negotiationId: message.payload.negotiationId,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].COUPON_GENERATED)
  async handleCouponGenerated(@Payload() message: KafkaMessage) {
    this.logger.log(
      `Received escrow Kafka event ${KAFKA_EVENTS['escrow-sales-service'].COUPON_GENERATED} for negotiation ${message.payload.negotiationId}`,
    );

    await this.notificationsService.createNotification(
      Number(message.payload.buyerId),
      buildCouponCreatedNotificationMessage({
        announcementTitle: message.payload.announceTitle,
        finalPriceInFCFA: message.payload.finalPrice / 100,
      }),
    );

    await this.sendTemplatedEmailToUser({
      userId: message.payload.buyerId,
      subject: 'Nouvelle offre reçue',
      templateName: 'coupon-created-buyer',
      variables: {
        announcementTitle: quoteTitle(message.payload.announceTitle),
        couponCode: message.payload.code,
        finalPriceLabel: `${Number(message.payload.finalPrice / 100).toLocaleString('fr-FR')} FCFA`,
        expiresAtLabel: this.formatDateTime(message.payload.expiresAt),
      },
    });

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

    await this.notificationsService.createNotification(
      Number(message.payload.buyerId),
      buildCouponUpdatedNotificationMessage({
        announcementTitle: message.payload.announceTitle,
        previousFinalPriceInFCFA: message.payload.previousFinalPriceInFCFA,
        finalPriceInFCFA: message.payload.finalPriceInFCFA,
      }),
    );

    await this.sendTemplatedEmailToUser({
      userId: message.payload.buyerId,
      subject: 'Contre-offre reçue',
      templateName: 'coupon-updated-buyer',
      variables: {
        announcementTitle: quoteTitle(message.payload.announceTitle),
        couponCode: message.payload.code,
        previousPriceLabel:
          typeof message.payload.previousFinalPriceInFCFA === 'number'
            ? `${Number(message.payload.previousFinalPriceInFCFA).toLocaleString('fr-FR')} FCFA`
            : null,
        finalPriceLabel:
          typeof message.payload.finalPriceInFCFA === 'number'
            ? `${Number(message.payload.finalPriceInFCFA).toLocaleString('fr-FR')} FCFA`
            : null,
      },
    });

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

    const amountInFcfa = this.resolveAmountInFcfa(message.payload);

    await this.notificationsService.createNotification(
      Number(message.payload.buyerId),
      buildBuyerPaymentConfirmedMessage(amountInFcfa),
    );

    const sellerIds = message.payload.uniqueSellers ?? [];

    await Promise.all([
      ...(message.payload.fulfillmentMode === 'MANUAL'
        ? [
            this.sendTemplatedEmailToUser({
              userId: message.payload.buyerId,
              subject: 'Paiement confirmé',
                templateName: 'payment-confirmed-buyer-manual',
              variables: {
                amountLabel: `${amountInFcfa.toLocaleString('fr-FR')} FCFA`,
              },
            }),
          ]
        : []),
      ...sellerIds.map((sellerId: string | number) =>
        this.notificationsService.createNotification(
          Number(sellerId),
          buildSellerPaymentReceivedMessage({
            amount: amountInFcfa,
            itemNames: message.payload.sellerItemNames?.[String(sellerId)] ?? [],
          }),
        ),
      ),
      ...(message.payload.fulfillmentMode === 'MANUAL'
        ? sellerIds.map((sellerId: string | number) =>
            this.sendTemplatedEmailToUser({
              userId: sellerId,
              subject: 'Paiement reçu et sécurisé',
              templateName: 'payment-received-seller-manual',
              variables: {
                amountLabel: `${amountInFcfa.toLocaleString('fr-FR')} FCFA`,
                itemLabel:
                  summarizeItemNames(
                    message.payload.sellerItemNames?.[String(sellerId)] ?? [],
                  ) ?? 'votre article',
              },
            }),
          )
        : []),
    ]);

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

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_READY_FOR_SETTLEMENT)
  async handleEscrowReadyForSettlement(@Payload() message: KafkaMessage) {
    const payload = unwrapKafkaPayload<any>(message);

    if (!payload?.sellerId) {
      return;
    }

    const isManualBuyerConfirmation =
      payload.settlementTrigger === 'BUYER_CONFIRMED_MANUAL';
    const notificationMessage = isManualBuyerConfirmation
      ? buildSellerSettlementStartedMessage()
      : buildSellerSettlementReleasedAfterReviewMessage();

    await this.notificationsService.createNotification(
      Number(payload.sellerId),
      notificationMessage,
    );

    if (!isManualBuyerConfirmation) {
      return;
    }

    await this.sendTemplatedEmailToUser({
      userId: payload.sellerId,
      subject: 'Paiement validé',
      templateName: 'seller-payment-transfer-started',
      variables: {
        title: 'Paiement validé',
        intro:
          "L'acheteur a confirmé avoir reçu l'article. Le transfert de votre paiement est en cours.",
        orderId: payload.orderId,
      },
    });
  }
}
