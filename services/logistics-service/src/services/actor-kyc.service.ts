import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import {
  parseStorageReference,
  STORAGE,
  type StorageRegistry,
} from '@lebonplan/shared-storage';
import {
  KAFKA_EVENTS,
  KafkaProducerService,
  type LogisticsKycActorRejectedEventPayload,
  type LogisticsKycDocumentApprovedEventPayload,
  type LogisticsKycDocumentRejectedEventPayload,
} from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';
import { AgencyRepository } from '../repositories/agency.repository';
import { KycDocumentRepository } from '../repositories/kyc-document.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import type { Agency, KycDocument } from '../database/schema';
import type { UploadedFilePayload } from '../types/uploaded-file.type';

type ActorType = 'TRANSPORTER' | 'RELAY_POINT' | 'AGENCY';
type ActorKycStatus = 'pending' | 'approved' | 'rejected' | 'exempt';
type KycDocumentType =
  | 'IDENTITY_FRONT'
  | 'IDENTITY_BACK'
  | 'SELFIE'
  | 'DRIVING_LICENSE'
  | 'VEHICLE_PHOTO'
  | 'SHOP_FRONT_PHOTO'
  | 'SHOP_INTERIOR_PHOTO'
  | 'SIGNED_CONTRACT';
type KycDocumentStatus = 'pending' | 'approved' | 'rejected';

@Injectable()
export class ActorKycService {
  private readonly kycDiskName = process.env.LOGISTICS_KYC_DISK_NAME || 'kyc';

  constructor(
    private readonly transporterRepo: TransporterRepository,
    private readonly relayPointRepo: RelayPointRepository,
    private readonly agencyRepo: AgencyRepository,
    private readonly kycDocumentRepo: KycDocumentRepository,
    private readonly logger: LoggerService,
    private readonly kafkaProducer: KafkaProducerService,
    @Inject(STORAGE)
    private readonly storage: StorageRegistry,
  ) {}

  private async getActorNotificationContext(actorType: ActorType, actorId: string): Promise<{
    actorName: string;
    recipientUserId: string;
    currentStatus: ActorKycStatus;
  }> {
    if (actorType === 'TRANSPORTER') {
      const actor = await this.transporterRepo.findById(actorId);
      if (!actor) {
        throw new NotFoundException(`TRANSPORTER ${actorId} introuvable`);
      }

      return {
        actorName: actor.name,
        recipientUserId: actor.representantId,
        currentStatus: actor.kycStatus,
      };
    }

    if (actorType === 'RELAY_POINT') {
      const actor = await this.relayPointRepo.findById(actorId);
      if (!actor) {
        throw new NotFoundException(`RELAY_POINT ${actorId} introuvable`);
      }

      return {
        actorName: actor.name,
        recipientUserId: actor.representantId,
        currentStatus: actor.kycStatus,
      };
    }

    const actor = await this.agencyRepo.findById(actorId);
    if (!actor) {
      throw new NotFoundException(`AGENCY ${actorId} introuvable`);
    }

    return {
      actorName: actor.name,
      recipientUserId: actor.ownerId,
      currentStatus: actor.kycStatus,
    };
  }

  private requiredDocumentTypes(actorType: ActorType): KycDocumentType[] {
    if (actorType === 'TRANSPORTER') {
      return ['IDENTITY_FRONT', 'IDENTITY_BACK', 'SELFIE', 'VEHICLE_PHOTO', 'SIGNED_CONTRACT'];
    }

    if (actorType === 'RELAY_POINT') {
      return ['IDENTITY_FRONT', 'IDENTITY_BACK', 'SHOP_FRONT_PHOTO', 'SHOP_INTERIOR_PHOTO', 'SIGNED_CONTRACT'];
    }

    return ['SIGNED_CONTRACT'];
  }

  private async ensureActorExists(actorType: ActorType, actorId: string): Promise<void> {
    const actor = actorType === 'TRANSPORTER'
      ? await this.transporterRepo.findById(actorId)
      : actorType === 'RELAY_POINT'
        ? await this.relayPointRepo.findById(actorId)
        : await this.agencyRepo.findById(actorId);

    if (!actor) {
      throw new NotFoundException(`${actorType} ${actorId} introuvable`);
    }
  }

  private async findManagedAgency(actorType: ActorType, actorId: string): Promise<Agency | null> {
    if (actorType === 'AGENCY') {
      return null;
    }

    const agencyId = actorType === 'TRANSPORTER'
      ? await this.agencyRepo.findAgencyByTransporterId(actorId)
      : await this.agencyRepo.findAgencyByRelayPointId(actorId);
    return agencyId ? this.agencyRepo.findById(agencyId) : null;
  }

  private async applyAgencyKycInheritanceToActors(agencyId: string): Promise<void> {
    const agency = await this.agencyRepo.findById(agencyId);
    if (agency?.kycStatus !== 'exempt') {
      return;
    }

    /*
     * Exempting an agency is the only agency-level shortcut that propagates to
     * actors. It must cover both actor families: transporters and relay points.
     */
    const [transporterIds, relayPointIds] = await Promise.all([
      this.agencyRepo.findTransportersByAgencyId(agencyId),
      this.agencyRepo.findRelayPointsByAgencyId(agencyId),
    ]);

    await Promise.all([
      ...transporterIds.map((transporterId) =>
        this.transporterRepo.update(transporterId, { kycStatus: 'exempt' }),
      ),
      ...relayPointIds.map((relayPointId) =>
        this.relayPointRepo.update(relayPointId, { kycStatus: 'exempt' }),
      ),
    ]);
  }

  async uploadDocument(
    actorType: ActorType,
    actorId: string,
    documentType: KycDocumentType,
    file: UploadedFilePayload,
  ): Promise<KycDocument> {
    await this.ensureActorExists(actorType, actorId);

    if (!file?.buffer?.length) {
      throw new BadRequestException('Fichier KYC manquant');
    }

    const disk = this.storage.disk(this.kycDiskName);
    const extension = path.extname(file.originalname || '') || '.bin';
    const storagePath = `${actorType.toLowerCase()}/${actorId}/${documentType.toLowerCase()}-${randomUUID()}${extension}`;
    const stored = await disk.write(storagePath, file.buffer, {
      contentType: file.mimetype || 'application/octet-stream',
    });

    const document = await this.kycDocumentRepo.create({
      actorType,
      actorId,
      documentType,
      storageRef: stored.reference,
      originalFilename: file.originalname,
      mimeType: file.mimetype || 'application/octet-stream',
      status: 'pending',
    });

    await this.syncActorKycStatus(actorType, actorId);

    return document;
  }

  async listDocuments(actorType: ActorType, actorId: string): Promise<KycDocument[]> {
    await this.ensureActorExists(actorType, actorId);
    return this.kycDocumentRepo.findByActor(actorType, actorId);
  }

  async getDocumentBinary(
    documentId: string,
    expectedActor: { actorType: ActorType; actorId: string },
  ): Promise<{
    content: Buffer;
    contentType: string;
    originalFilename: string;
    document: KycDocument;
  }> {
    const document = await this.kycDocumentRepo.findById(documentId);
    if (!document) {
      throw new NotFoundException(`Document KYC ${documentId} introuvable`);
    }

    if (
      document.actorType !== expectedActor.actorType ||
      document.actorId !== expectedActor.actorId
    ) {
      throw new NotFoundException(`Document KYC ${documentId} introuvable pour cet acteur`);
    }

    const parsedReference = parseStorageReference(document.storageRef);
    if (!parsedReference) {
      throw new BadRequestException(`Référence de stockage KYC invalide pour ${documentId}`);
    }

    const disk = this.storage.disk(parsedReference.disk);
    const payload = await disk.read(parsedReference.path);

    return {
      content: payload.content,
      contentType: payload.contentType || document.mimeType || 'application/octet-stream',
      originalFilename: document.originalFilename,
      document,
    };
  }

  async reviewDocument(
    documentId: string,
    review: { status: KycDocumentStatus; rejectionReason?: string | null },
    reviewerId: string,
  ): Promise<KycDocument> {
    const existing = await this.kycDocumentRepo.findById(documentId);
    if (!existing) {
      throw new NotFoundException(`Document KYC ${documentId} introuvable`);
    }

    const context = await this.getActorNotificationContext(existing.actorType, existing.actorId);

    const updated = await this.kycDocumentRepo.update(documentId, {
      status: review.status,
      rejectionReason: review.status === 'rejected' ? review.rejectionReason ?? null : null,
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
    });

    if (!updated) {
      throw new NotFoundException(`Document KYC ${documentId} introuvable`);
    }

    await this.syncActorKycStatus(updated.actorType, updated.actorId);

    if (existing.status !== updated.status) {
      const basePayload = {
        actorType: updated.actorType,
        actorId: updated.actorId,
        actorName: context.actorName,
        recipientUserId: context.recipientUserId,
        documentId: updated.id,
        documentType: updated.documentType,
        reviewedAt: (updated.reviewedAt ?? new Date()).toISOString(),
      };

      if (updated.status === 'approved') {
        await this.kafkaProducer.emit(
          KAFKA_EVENTS['logistics-service'].KYC_DOCUMENT_APPROVED,
          basePayload satisfies LogisticsKycDocumentApprovedEventPayload,
        );
      } else if (updated.status === 'rejected') {
        await this.kafkaProducer.emit(
          KAFKA_EVENTS['logistics-service'].KYC_DOCUMENT_REJECTED,
          {
            ...basePayload,
            rejectionReason: updated.rejectionReason,
          } satisfies LogisticsKycDocumentRejectedEventPayload,
        );
      }
    }

    return updated;
  }

  async setActorApproved(actorType: ActorType, actorId: string): Promise<void> {
    await this.ensureActorExists(actorType, actorId);
    if (actorType === 'AGENCY') {
      await this.applyActorKycStatus(actorType, actorId, 'exempt');
      await this.applyAgencyKycInheritanceToActors(actorId);
      return;
    }

    const managedAgency = await this.findManagedAgency(actorType, actorId);
    if (managedAgency?.kycStatus === 'exempt') {
      await this.applyActorKycStatus(actorType, actorId, 'exempt');
      return;
    }

    await this.applyActorKycStatus(actorType, actorId, 'approved');
  }

  async setActorRejected(actorType: ActorType, actorId: string, reason?: string): Promise<void> {
    const context = await this.getActorNotificationContext(actorType, actorId);
    await this.applyActorKycStatus(actorType, actorId, 'rejected');

    const documents = await this.kycDocumentRepo.findByActor(actorType, actorId);
    await Promise.all(documents.map((document) => this.kycDocumentRepo.update(document.id, {
      status: 'rejected',
      rejectionReason: reason ?? document.rejectionReason ?? null,
      reviewedAt: new Date(),
    })));

    if (context.currentStatus !== 'rejected') {
      await this.kafkaProducer.emit(
        KAFKA_EVENTS['logistics-service'].KYC_ACTOR_REJECTED,
        {
          actorType,
          actorId,
          actorName: context.actorName,
          recipientUserId: context.recipientUserId,
          reason: reason ?? null,
          reviewedAt: new Date().toISOString(),
        } satisfies LogisticsKycActorRejectedEventPayload,
      );
    }
  }

  async syncActorKycStatus(actorType: ActorType, actorId: string): Promise<ActorKycStatus> {
    await this.ensureActorExists(actorType, actorId);

    const managedAgency = await this.findManagedAgency(actorType, actorId);
    if (managedAgency?.kycStatus === 'exempt') {
      await this.applyActorKycStatus(actorType, actorId, 'exempt');
      return 'exempt';
    }

    const requiredTypes = this.requiredDocumentTypes(actorType);
    const documents = await this.kycDocumentRepo.findByActorAndTypes(actorType, actorId, requiredTypes);
    const latestByType = new Map<KycDocumentType, KycDocument>();

    for (const document of documents) {
      if (!latestByType.has(document.documentType)) {
        latestByType.set(document.documentType as KycDocumentType, document);
      }
    }

    let nextStatus: ActorKycStatus = 'pending';

    if (requiredTypes.some((type) => !latestByType.has(type))) {
      nextStatus = 'pending';
    } else {
      const statuses = requiredTypes.map((type) => latestByType.get(type)!.status);
      if (statuses.some((status) => status === 'rejected')) {
        nextStatus = 'rejected';
      } else if (actorType === 'AGENCY') {
        nextStatus = 'pending';
      } else if (statuses.every((status) => status === 'approved')) {
        nextStatus = 'approved';
      } else {
        nextStatus = 'pending';
      }
    }

    await this.applyActorKycStatus(actorType, actorId, nextStatus);
    return nextStatus;
  }

  private async applyActorKycStatus(actorType: ActorType, actorId: string, status: ActorKycStatus): Promise<void> {
    if (actorType === 'TRANSPORTER') {
      await this.transporterRepo.update(actorId, { kycStatus: status });
    } else if (actorType === 'RELAY_POINT') {
      await this.relayPointRepo.update(actorId, { kycStatus: status });
    } else {
      await this.agencyRepo.update(actorId, { kycStatus: status });
    }

    this.logger.info('Actor KYC status updated', { actorType, actorId, status });
  }
}
