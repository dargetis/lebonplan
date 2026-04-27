import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import {
  parseStorageReference,
  type StorageRegistry,
} from '@lebonplan/shared-storage';
import { LoggerService } from '@lebonplan/shared-logging';
import { AgencyRepository } from '../repositories/agency.repository';
import { KycDocumentRepository } from '../repositories/kyc-document.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import type { KycDocument } from '../database/schema';
import { LOGISTICS_STORAGE_REGISTRY } from './logistics-storage-registry.provider';

type ActorType = 'TRANSPORTER' | 'RELAY_POINT' | 'AGENCY';
type ActorKycStatus = 'pending' | 'approved' | 'rejected' | 'exempt';
type KycDocumentType =
  | 'IDENTITY'
  | 'SELFIE'
  | 'DRIVING_LICENSE'
  | 'VEHICLE_PHOTO'
  | 'SHOP_FRONT_PHOTO'
  | 'SHOP_INTERIOR_PHOTO'
  | 'SIGNED_CONTRACT';
type KycDocumentStatus = 'pending' | 'approved' | 'rejected';

@Injectable()
export class ActorKycService {
  private readonly kycDiskName = process.env.LOGISTICS_KYC_DISK_NAME || 'logistics-kyc-private';

  constructor(
    private readonly transporterRepo: TransporterRepository,
    private readonly relayPointRepo: RelayPointRepository,
    private readonly agencyRepo: AgencyRepository,
    private readonly kycDocumentRepo: KycDocumentRepository,
    private readonly logger: LoggerService,
    @Inject(LOGISTICS_STORAGE_REGISTRY)
    private readonly storage: StorageRegistry,
  ) {}

  private requiredDocumentTypes(actorType: ActorType): KycDocumentType[] {
    if (actorType === 'TRANSPORTER') {
      return ['IDENTITY', 'SELFIE', 'VEHICLE_PHOTO', 'SIGNED_CONTRACT'];
    }

    if (actorType === 'RELAY_POINT') {
      return ['IDENTITY', 'SHOP_FRONT_PHOTO', 'SHOP_INTERIOR_PHOTO', 'SIGNED_CONTRACT'];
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

  private async isAgencyManaged(actorType: ActorType, actorId: string): Promise<boolean> {
    if (actorType === 'AGENCY') {
      return false;
    }

    const agencyId = actorType === 'TRANSPORTER'
      ? await this.agencyRepo.findAgencyByTransporterId(actorId)
      : await this.agencyRepo.findAgencyByRelayPointId(actorId);
    return !!agencyId;
  }

  async uploadDocument(
    actorType: ActorType,
    actorId: string,
    documentType: KycDocumentType,
    file: Express.Multer.File,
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
    return updated;
  }

  async setActorApproved(actorType: ActorType, actorId: string): Promise<void> {
    await this.ensureActorExists(actorType, actorId);
    if (actorType === 'AGENCY') {
      await this.applyActorKycStatus(actorType, actorId, 'exempt');
      return;
    }

    if (await this.isAgencyManaged(actorType, actorId)) {
      await this.applyActorKycStatus(actorType, actorId, 'exempt');
      return;
    }

    await this.applyActorKycStatus(actorType, actorId, 'approved');
  }

  async setActorRejected(actorType: ActorType, actorId: string, reason?: string): Promise<void> {
    await this.ensureActorExists(actorType, actorId);
    await this.applyActorKycStatus(actorType, actorId, 'rejected');

    const documents = await this.kycDocumentRepo.findByActor(actorType, actorId);
    await Promise.all(documents.map((document) => this.kycDocumentRepo.update(document.id, {
      status: 'rejected',
      rejectionReason: reason ?? document.rejectionReason ?? null,
      reviewedAt: new Date(),
    })));
  }

  async syncActorKycStatus(actorType: ActorType, actorId: string): Promise<ActorKycStatus> {
    await this.ensureActorExists(actorType, actorId);

    if (await this.isAgencyManaged(actorType, actorId)) {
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
