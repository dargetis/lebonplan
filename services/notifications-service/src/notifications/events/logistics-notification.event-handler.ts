import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
import { EmailNotificationService } from '../email-notification.service';
import { UsersKafkaService, UserContact } from '../services/users.kafka.service';

@Controller()
export class LogisticsNotificationEventHandler {
  private readonly logger = new Logger(LogisticsNotificationEventHandler.name);

  constructor(
    private readonly emailService: EmailNotificationService,
    private readonly usersKafkaService: UsersKafkaService,
  ) {}

  // ─── Étape 1 : Paiement validé → colis créé ───────────────────────────────
  @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_GENERATED)
  async handlePackageGenerated(@Payload() message: any) {
    const payload = unwrapKafkaPayload(message);
    this.logger.log(`[PACKAGE_GENERATED] orderId=${payload.orderId} packageId=${payload.packageId}`);

    const [buyer, seller] = await Promise.all([
      this.usersKafkaService.getUserContact(payload.buyerId),
      this.usersKafkaService.getUserContact(payload.sellerId),
    ]);

    const variables = {
      orderId: payload.orderId,
      trackingCode: payload.trackingCode,
      packageId: payload.packageId,
    };

    await Promise.allSettled([
      buyer && this.sendEmail(buyer, 'Votre paiement a été validé – LEBONPLAN', 'payment-validated-buyer', {
        ...variables,
        username: buyer.username,
      }),
      seller && this.sendEmail(seller, 'Nouvelle commande reçue – LEBONPLAN', 'payment-validated-seller', {
        ...variables,
        username: seller.username,
      }),
    ]);
  }

  // ─── Étapes 2-5 : Scan d'étape ────────────────────────────────────────────
  @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_STEP_COMPLETED)
  async handlePackageStepCompleted(@Payload() message: any) {
    const payload = unwrapKafkaPayload(message);
    const { previousStepHandlerType, previousStepRecipientType } = payload;

    this.logger.log(
      `[PACKAGE_STEP_COMPLETED] handler=${previousStepHandlerType} recipient=${previousStepRecipientType} packageId=${payload.packageId}`,
    );

    const variables = {
      orderId: payload.orderId,
      trackingCode: payload.trackingCode,
      packageId: payload.packageId,
    };

    // Étape 2 : Vendeur dépose le colis au point relais
    if (previousStepHandlerType === 'SELLER') {
      const [buyer, seller] = await Promise.all([
        this.usersKafkaService.getUserContact(payload.buyerId),
        this.usersKafkaService.getUserContact(payload.sellerId),
      ]);

      await Promise.allSettled([
        buyer && this.sendEmail(buyer, 'Votre colis a été déposé – LEBONPLAN', 'package-deposited-buyer', {
          ...variables,
          username: buyer.username,
        }),
        seller && this.sendEmail(seller, 'Dépôt de colis confirmé – LEBONPLAN', 'package-deposited-seller', {
          ...variables,
          username: seller.username,
        }),
      ]);
      return;
    }

    // Étape 3 : Point relais confirme (remet au transporteur)
    if (previousStepHandlerType === 'RELAY_POINT' && previousStepRecipientType === 'TRANSPORTER') {
      const [buyer, seller] = await Promise.all([
        this.usersKafkaService.getUserContact(payload.buyerId),
        this.usersKafkaService.getUserContact(payload.sellerId),
      ]);

      await Promise.allSettled([
        buyer && this.sendEmail(buyer, 'Votre colis est pris en charge – LEBONPLAN', 'relay-confirmed-buyer', {
          ...variables,
          username: buyer.username,
        }),
        seller && this.sendEmail(seller, 'Colis remis au transporteur – LEBONPLAN', 'relay-confirmed-seller', {
          ...variables,
          username: seller.username,
        }),
      ]);
      return;
    }

    // Étapes 4 & 5 : Transporteur en action (récupère ou dépose)
    if (previousStepHandlerType === 'TRANSPORTER') {
      const buyer = await this.usersKafkaService.getUserContact(payload.buyerId);

      const isDeliveredToRelayPoint = payload.nextStepHandlerType === 'RELAY_POINT' || payload.nextStepRecipientType === 'BUYER';
      const subject = isDeliveredToRelayPoint
        ? 'Votre colis est arrivé au point relais – LEBONPLAN'
        : 'Votre colis est en cours de livraison – LEBONPLAN';

      if (buyer) {
        await this.sendEmail(buyer, subject, 'transporter-action-buyer', {
          ...variables,
          username: buyer.username,
          isAtRelayPoint: isDeliveredToRelayPoint,
        });
      }
      return;
    }
  }

  // ─── Étape 7 : Colis livré → paiement en cours vers vendeur ──────────────
  @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED)
  async handlePackageDelivered(@Payload() message: any) {
    const payload = unwrapKafkaPayload(message);
    this.logger.log(`[PACKAGE_DELIVERED] orderId=${payload.orderId} packageId=${payload.packageId}`);

    const seller = await this.usersKafkaService.getUserContact(payload.sellerId);
    if (seller) {
      await this.sendEmail(
        seller,
        'Paiement en cours – Commande finalisée – LEBONPLAN',
        'payment-in-progress-seller',
        {
          orderId: payload.orderId,
          trackingCode: payload.trackingCode,
          packageId: payload.packageId,
          username: seller.username,
        },
      );
    }
  }

  // ─── Helper ───────────────────────────────────────────────────────────────
  private async sendEmail(
    user: UserContact,
    subject: string,
    templateName: string,
    variables: Record<string, any>,
  ): Promise<void> {
    try {
      const notif = await this.emailService.createEmailNotification(
        user.id,
        user.email,
        subject,
        templateName,
        variables,
      );
      await this.emailService.sendEmail(notif.id);
    } catch (err) {
      this.logger.error(
        `Failed to send email (template=${templateName}) to userId=${user.id}`,
        err,
      );
    }
  }
}
