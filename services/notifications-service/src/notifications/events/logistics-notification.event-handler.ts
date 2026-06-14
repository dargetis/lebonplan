import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
  KAFKA_EVENTS,
  unwrapKafkaPayload,
  type AgencyAttachmentRequestApprovedEventPayload,
  type AgencyAttachmentRequestCreatedEventPayload,
  type AgencyAttachmentRequestRejectedEventPayload,
  type LogisticsActorType,
  type LogisticsKycActorRejectedEventPayload,
  type LogisticsKycDocumentApprovedEventPayload,
  type LogisticsKycDocumentRejectedEventPayload,
  type LogisticsKycDocumentType,
} from '@lebonplan/shared-kafka';
import { EmailNotificationService } from '../email-notification.service';
import { NotificationsService } from '../notifications.service';
import { UsersKafkaService, UserContact } from '../services/users.kafka.service';
import { buildSellerSettlementStartedMessage } from '../notification-copy';

@Controller()
export class LogisticsNotificationEventHandler {
  private readonly logger = new Logger(LogisticsNotificationEventHandler.name);

  constructor(
    private readonly emailService: EmailNotificationService,
    private readonly notificationsService: NotificationsService,
    private readonly usersKafkaService: UsersKafkaService,
  ) {}

  private actorTypeLabel(actorType: LogisticsActorType | 'TRANSPORTER' | 'RELAY_POINT'): string {
    switch (actorType) {
      case 'TRANSPORTER':
        return 'transporteur';
      case 'RELAY_POINT':
        return 'point relais';
      case 'AGENCY':
        return 'agence';
    }

    throw new Error(`Unsupported actor type: ${String(actorType)}`);
  }

  private documentTypeLabel(documentType: LogisticsKycDocumentType): string {
    switch (documentType) {
      case 'IDENTITY_FRONT':
        return "pièce d'identité recto";
      case 'IDENTITY_BACK':
        return "pièce d'identité verso";
      case 'SELFIE':
        return 'selfie';
      case 'DRIVING_LICENSE':
        return 'permis de conduire';
      case 'VEHICLE_PHOTO':
        return 'photo du véhicule';
      case 'SHOP_FRONT_PHOTO':
        return 'photo de façade';
      case 'SHOP_INTERIOR_PHOTO':
        return "photo de l'intérieur";
      case 'SIGNED_CONTRACT':
        return 'contrat signé';
      default:
        return documentType;
    }
  }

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
        buildSellerSettlementStartedMessage(),
      );
    }
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].KYC_DOCUMENT_APPROVED)
  async handleKycDocumentApproved(@Payload() message: any) {
    const payload = unwrapKafkaPayload<LogisticsKycDocumentApprovedEventPayload>(message);
    const recipient = await this.usersKafkaService.getUserContact(payload.recipientUserId);
    if (!recipient) {
      this.logger.warn(
        `[KYC_DOCUMENT_APPROVED] contact introuvable userId=${payload.recipientUserId} actorId=${payload.actorId}`,
      );
      return;
    }

    await this.sendEmail(
      recipient,
      'Votre document KYC a été validé',
      'kyc-document-approved',
      {
        username: recipient.username,
        actorName: payload.actorName,
        actorTypeLabel: this.actorTypeLabel(payload.actorType),
        documentTypeLabel: this.documentTypeLabel(payload.documentType),
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].KYC_DOCUMENT_REJECTED)
  async handleKycDocumentRejected(@Payload() message: any) {
    const payload = unwrapKafkaPayload<LogisticsKycDocumentRejectedEventPayload>(message);
    const recipient = await this.usersKafkaService.getUserContact(payload.recipientUserId);
    if (!recipient) {
      this.logger.warn(
        `[KYC_DOCUMENT_REJECTED] contact introuvable userId=${payload.recipientUserId} actorId=${payload.actorId}`,
      );
      return;
    }

    await this.sendEmail(
      recipient,
      'Votre document KYC a été rejeté',
      'kyc-document-rejected',
      {
        username: recipient.username,
        actorName: payload.actorName,
        actorTypeLabel: this.actorTypeLabel(payload.actorType),
        documentTypeLabel: this.documentTypeLabel(payload.documentType),
        rejectionReason: payload.rejectionReason,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].KYC_ACTOR_REJECTED)
  async handleKycActorRejected(@Payload() message: any) {
    const payload = unwrapKafkaPayload<LogisticsKycActorRejectedEventPayload>(message);
    const recipient = await this.usersKafkaService.getUserContact(payload.recipientUserId);
    if (!recipient) {
      this.logger.warn(
        `[KYC_ACTOR_REJECTED] contact introuvable userId=${payload.recipientUserId} actorId=${payload.actorId}`,
      );
      return;
    }

    await this.sendEmail(
      recipient,
      'Votre dossier KYC a été rejeté',
      'kyc-actor-rejected',
      {
        username: recipient.username,
        actorName: payload.actorName,
        actorTypeLabel: this.actorTypeLabel(payload.actorType),
        rejectionReason: payload.reason,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].AGENCY_ATTACHMENT_REQUEST_CREATED)
  async handleAgencyAttachmentRequestCreated(@Payload() message: any) {
    const payload = unwrapKafkaPayload<AgencyAttachmentRequestCreatedEventPayload>(message);
    const recipient = await this.usersKafkaService.getUserContact(payload.agencyOwnerUserId);
    if (!recipient) {
      this.logger.warn(
        `[AGENCY_ATTACHMENT_REQUEST_CREATED] contact introuvable userId=${payload.agencyOwnerUserId} requestId=${payload.requestId}`,
      );
      return;
    }

    await this.sendEmail(
      recipient,
      'Nouvelle demande de rattachement à votre agence',
      'agency-attachment-request-created',
      {
        username: recipient.username,
        agencyName: payload.agencyName,
        actorName: payload.actorName,
        actorTypeLabel: this.actorTypeLabel(payload.actorType),
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].AGENCY_ATTACHMENT_REQUEST_APPROVED)
  async handleAgencyAttachmentRequestApproved(@Payload() message: any) {
    const payload = unwrapKafkaPayload<AgencyAttachmentRequestApprovedEventPayload>(message);
    const recipient = await this.usersKafkaService.getUserContact(payload.requesterUserId);
    if (!recipient) {
      this.logger.warn(
        `[AGENCY_ATTACHMENT_REQUEST_APPROVED] contact introuvable userId=${payload.requesterUserId} requestId=${payload.requestId}`,
      );
      return;
    }

    await this.sendEmail(
      recipient,
      'Votre demande de rattachement a été acceptée',
      'agency-attachment-request-approved',
      {
        username: recipient.username,
        agencyName: payload.agencyName,
        actorName: payload.actorName,
        actorTypeLabel: this.actorTypeLabel(payload.actorType),
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].AGENCY_ATTACHMENT_REQUEST_REJECTED)
  async handleAgencyAttachmentRequestRejected(@Payload() message: any) {
    const payload = unwrapKafkaPayload<AgencyAttachmentRequestRejectedEventPayload>(message);
    const recipient = await this.usersKafkaService.getUserContact(payload.requesterUserId);
    if (!recipient) {
      this.logger.warn(
        `[AGENCY_ATTACHMENT_REQUEST_REJECTED] contact introuvable userId=${payload.requesterUserId} requestId=${payload.requestId}`,
      );
      return;
    }

    await this.sendEmail(
      recipient,
      'Votre demande de rattachement a été rejetée',
      'agency-attachment-request-rejected',
      {
        username: recipient.username,
        agencyName: payload.agencyName,
        actorName: payload.actorName,
        actorTypeLabel: this.actorTypeLabel(payload.actorType),
        rejectionReason: payload.rejectionReason,
      },
    );
  }

  // ─── Helper ───────────────────────────────────────────────────────────────
  private async sendEmail(
    user: UserContact,
    subject: string,
    templateName: string,
    variables: Record<string, any>,
    notificationMessage?: string,
  ): Promise<void> {
    try {
      const notif = await this.emailService.createEmailNotification(
        user.id,
        user.email,
        subject,
        templateName,
        variables,
      );
      await this.notificationsService.createNotification(
        user.id,
        notificationMessage ?? subject,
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
