import { Injectable, NotFoundException, BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  KAFKA_EVENTS,
  KafkaProducerService,
  type AgencyAttachmentRequestApprovedEventPayload,
  type AgencyAttachmentRequestCreatedEventPayload,
  type AgencyAttachmentRequestRejectedEventPayload,
} from '@lebonplan/shared-kafka';
import { AgencyRepository } from '../repositories/agency.repository';
import { AgencyAttachmentRequestRepository } from '../repositories/agency-attachment-request.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { LoggerService } from '@lebonplan/shared-logging';
import { Agency, Transporter, RelayPoint, NewAgency, NewTransporter, NewRelayPoint } from '../database/schema';
import { CreateAgencyDto, UpdateAgencyDto, RegisterAgencyDto } from '../dto/agency.dto';
import {
  AgencyAttachmentActorTypeDto,
  AgencyInvitationCodeResponseDto,
  AgencyAttachmentRequestResponseDto,
  AgencyAttachmentRequestStatusDto,
  CreateAgencyAttachmentRequestDto,
  ReviewAgencyAttachmentRequestDto,
} from '../dto/agency-attachment-request.dto';
import { CreateTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';
import { CreateRelayPointDto, UpdateRelayPointDto } from '../dto/relay-point.dto';
import { DeliveryService } from './delivery.service';
import { StepManagementService } from './step-management.service';
import { UserRoleSyncService } from './user-role-sync.service';
import { KycStatusDto } from '../dto/kyc.dto';
import { TransportAssignmentService } from './transport-assignment.service';

/**
 * Service de gestion des agences de transport
 *
 * Règles métier:
 * - Un user (agency_owner) ne peut créer qu'UNE seule agence
 * - Une agence peut avoir plusieurs transporteurs et points relais
 * - Un transporteur/point relais ne peut appartenir qu'à UNE agence à la fois (contrainte UNIQUE en DB)
 */
@Injectable()
export class AgencyService {
  constructor(
    private readonly agencyRepo: AgencyRepository,
    private readonly agencyAttachmentRequestRepo: AgencyAttachmentRequestRepository,
    private readonly transporterRepo: TransporterRepository,
    private readonly relayPointRepo: RelayPointRepository,
    private readonly deliveryService: DeliveryService,
    private readonly stepManagementService: StepManagementService,
    private readonly userRoleSyncService: UserRoleSyncService,
    private readonly transportAssignmentService: TransportAssignmentService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) {}

  private validateDtoSnapshot<T extends object>(cls: new () => T, data: Record<string, unknown>): void {
    const dto = plainToInstance(cls, data);
    const errors = validateSync(dto, {
      whitelist: true,
      forbidNonWhitelisted: false,
    });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }
  }

  private isAgencyOperational(agency: Agency): boolean {
    return agency.isActive && (agency.kycStatus === 'approved' || agency.kycStatus === 'exempt');
  }

  private async applyAgencyKycInheritance(
    agencyId: string,
    actorType: 'TRANSPORTER' | 'RELAY_POINT',
    actorId: string,
  ): Promise<void> {
    const agency = await this.findById(agencyId);

    /*
     * KYC inheritance is intentionally narrow:
     * - direct agency attachment, invitation-code approval, and create-in-agency all call
     *   addTransporter/addRelayPoint, so this central rule covers every attachment path;
     * - only an exempt agency exempts its transporters and relay points;
     * - an approved or pending agency does not auto-approve attached actors;
     * - removing an actor from an agency does not downgrade its KYC status.
     */
    if (agency.kycStatus !== 'exempt') {
      return;
    }

    if (actorType === 'TRANSPORTER') {
      await this.transporterRepo.update(actorId, { kycStatus: 'exempt' });
    } else {
      await this.relayPointRepo.update(actorId, { kycStatus: 'exempt' });
    }
  }

  private async applyAgencyKycInheritanceToAllActors(agencyId: string): Promise<void> {
    const agency = await this.findById(agencyId);
    if (agency.kycStatus !== 'exempt') {
      return;
    }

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

  private normalizeInvitationCode(code: string): string {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      throw new BadRequestException("Le code d'invitation est obligatoire");
    }
    return normalized;
  }

  private generateInvitationCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = randomBytes(8);
    return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
  }

  private async generateUniqueInvitationCode(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const candidate = this.generateInvitationCode();
      const existing = await this.agencyRepo.findByInvitationCode(candidate);
      if (!existing) {
        return candidate;
      }
    }

    throw new ConflictException("Impossible de générer un code d'invitation unique");
  }

  private async buildAttachmentRequestResponse(
    request: {
      id: string;
      agencyId: string;
      actorType: 'TRANSPORTER' | 'RELAY_POINT';
      actorId: string;
      requesterUserId: string;
      submittedCode: string;
      status: 'pending' | 'approved' | 'rejected' | 'cancelled';
      rejectionReason: string | null;
      reviewedByUserId: string | null;
      reviewedAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
    },
  ): Promise<AgencyAttachmentRequestResponseDto> {
    const agency = await this.findById(request.agencyId);
    const actorName =
      request.actorType === AgencyAttachmentActorTypeDto.TRANSPORTER
        ? (await this.transporterRepo.findById(request.actorId))?.name
        : (await this.relayPointRepo.findById(request.actorId))?.name;

    return {
      id: request.id,
      agencyId: request.agencyId,
      agencyName: agency.name,
      actorType: request.actorType as AgencyAttachmentActorTypeDto,
      actorId: request.actorId,
      actorName: actorName ?? request.actorId,
      requesterUserId: request.requesterUserId,
      submittedCode: request.submittedCode,
      status: request.status as AgencyAttachmentRequestStatusDto,
      rejectionReason: request.rejectionReason,
      reviewedByUserId: request.reviewedByUserId,
      reviewedAt: request.reviewedAt,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
  }

  private async ensureActorOwnedByRequester(
    actorType: AgencyAttachmentActorTypeDto,
    actorId: string,
    requesterUserId: string,
  ): Promise<void> {
    if (actorType === AgencyAttachmentActorTypeDto.TRANSPORTER) {
      const transporter = await this.transporterRepo.findById(actorId);
      if (!transporter) {
        throw new NotFoundException(`Transporteur ${actorId} introuvable`);
      }

      if (transporter.representantId !== requesterUserId) {
        throw new ForbiddenException('Vous ne pouvez demander le rattachement que de vos propres transporteurs');
      }

      return;
    }

    const relayPoint = await this.relayPointRepo.findById(actorId);
    if (!relayPoint) {
      throw new NotFoundException(`Point relais ${actorId} introuvable`);
    }

    if (relayPoint.representantId !== requesterUserId) {
      throw new ForbiddenException('Vous ne pouvez demander le rattachement que de vos propres points relais');
    }
  }

  private async ensureActorNotAlreadyAttached(
    actorType: AgencyAttachmentActorTypeDto,
    actorId: string,
  ): Promise<void> {
    const existingAgencyId =
      actorType === AgencyAttachmentActorTypeDto.TRANSPORTER
        ? await this.agencyRepo.findAgencyByTransporterId(actorId)
        : await this.agencyRepo.findAgencyByRelayPointId(actorId);

    if (existingAgencyId) {
      throw new ConflictException('Cet acteur est deja rattache a une agence');
    }
  }

  private async ensureAgencyOperationalForOwner(agencyId: string, ownerId: string): Promise<Agency> {
    const agency = await this.findById(agencyId);

    if (agency.ownerId !== ownerId) {
      throw new ForbiddenException('Vous ne pouvez gérer que votre propre agence');
    }

    if (!this.isAgencyOperational(agency)) {
      throw new ForbiddenException(
        'Cette agence n’est pas encore vérifiée pour les opérations. Complétez le dossier puis attendez l’activation admin.',
      );
    }

    return agency;
  }

  /**
   * Créer une nouvelle agence
   * Validation: Un user ne peut créer qu'une seule agence
   */
  async create(createAgencyDto: CreateAgencyDto): Promise<Agency> {
    this.logger.info('Creating new agency', { ownerId: createAgencyDto.ownerId });

    // Vérifier si le user a déjà une agence
    const existingAgency = await this.agencyRepo.findByOwnerId(createAgencyDto.ownerId);
    if (existingAgency) {
      throw new ConflictException(
        `L'utilisateur ${createAgencyDto.ownerId} possède déjà une agence (${existingAgency.name}). ` +
        `Un agency_owner ne peut gérer qu'une seule agence.`
      );
    }

    try {
      const newAgency = await this.agencyRepo.create({
        ...createAgencyDto,
        invitationCode: null,
      });
      await this.userRoleSyncService.ensureRole(createAgencyDto.ownerId, 'agency_owner');
      this.logger.info('Agency created successfully', { agencyId: newAgency.id, name: newAgency.name });
      return newAgency;
    } catch (error) {
      this.logger.error('Failed to create agency',
        error instanceof Error ? error : new Error(String(error)),
        { ownerId: createAgencyDto.ownerId }
      );
      throw new BadRequestException('Impossible de créer l\'agence. Vérifiez les données fournies.');
    }
  }

  /**
   * Récupérer une agence par ID
   */
  async findById(id: string): Promise<Agency> {
    const agency = await this.agencyRepo.findById(id);
    if (!agency) {
      throw new NotFoundException(`Agence avec l'ID ${id} introuvable`);
    }
    return agency;
  }

  /**
   * Récupérer l'agence d'un propriétaire (agency_owner)
   */
  async findByOwnerId(ownerId: string): Promise<Agency> {
    const agency = await this.agencyRepo.findByOwnerId(ownerId);
    if (!agency) {
      throw new NotFoundException(`Aucune agence trouvée pour l'utilisateur ${ownerId}`);
    }
    return agency;
  }

  async findOptionalByOwnerId(ownerId: string): Promise<Agency | null> {
    return this.agencyRepo.findByOwnerId(ownerId);
  }

  async findAgencyIdByRelayPointId(relayPointId: string): Promise<string | null> {
    return this.agencyRepo.findAgencyByRelayPointId(relayPointId);
  }

  async findAgencyIdByTransporterId(transporterId: string): Promise<string | null> {
    return this.agencyRepo.findAgencyByTransporterId(transporterId);
  }

  /**
   * Lister toutes les agences (admin uniquement)
   */
  async findAll(): Promise<Agency[]> {
    return await this.agencyRepo.findAll();
  }

  /**
   * Lister les agences actives
   */
  async findActive(): Promise<Agency[]> {
    return await this.agencyRepo.findActive();
  }

  async getInvitationCode(ownerId: string): Promise<AgencyInvitationCodeResponseDto> {
    const agency = await this.findByOwnerId(ownerId);
    return {
      agencyId: agency.id,
      agencyName: agency.name,
      invitationCode: agency.invitationCode,
    };
  }

  async regenerateInvitationCode(ownerId: string): Promise<AgencyInvitationCodeResponseDto> {
    const agency = await this.findByOwnerId(ownerId);
    const invitationCode = await this.generateUniqueInvitationCode();
    const updated = await this.agencyRepo.update(agency.id, { invitationCode });
    const nextAgency = updated ?? agency;

    return {
      agencyId: nextAgency.id,
      agencyName: nextAgency.name,
      invitationCode: nextAgency.invitationCode,
    };
  }

  async createAttachmentRequest(
    requesterUserId: string,
    dto: CreateAgencyAttachmentRequestDto,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    const normalizedCode = this.normalizeInvitationCode(dto.code);
    const agency = await this.agencyRepo.findByInvitationCode(normalizedCode);
    if (!agency) {
      throw new NotFoundException("Code d'invitation invalide");
    }

    if (!this.isAgencyOperational(agency)) {
      throw new ConflictException("Cette agence n'est pas ouverte aux rattachements");
    }

    await this.ensureActorOwnedByRequester(dto.actorType, dto.actorId, requesterUserId);
    await this.ensureActorNotAlreadyAttached(dto.actorType, dto.actorId);

    const existingPendingRequest = await this.agencyAttachmentRequestRepo.findPendingByActor(
      dto.actorType,
      dto.actorId,
    );
    if (existingPendingRequest) {
      throw new ConflictException('Une demande de rattachement est deja en attente pour cet acteur');
    }

    const created = await this.agencyAttachmentRequestRepo.create({
      agencyId: agency.id,
      actorType: dto.actorType,
      actorId: dto.actorId,
      requesterUserId,
      submittedCode: normalizedCode,
      status: AgencyAttachmentRequestStatusDto.PENDING,
    });

    const response = await this.buildAttachmentRequestResponse(created);

    await this.kafkaProducer.emit(
      KAFKA_EVENTS['logistics-service'].AGENCY_ATTACHMENT_REQUEST_CREATED,
      {
        requestId: response.id,
        agencyId: response.agencyId,
        agencyName: response.agencyName,
        agencyOwnerUserId: agency.ownerId,
        actorType: response.actorType as 'TRANSPORTER' | 'RELAY_POINT',
        actorId: response.actorId,
        actorName: response.actorName,
        requesterUserId: response.requesterUserId,
      } satisfies AgencyAttachmentRequestCreatedEventPayload,
    );

    return response;
  }

  async listOwnAttachmentRequests(
    requesterUserId: string,
    filters?: {
      actorType?: AgencyAttachmentActorTypeDto;
      actorId?: string;
      status?: AgencyAttachmentRequestStatusDto;
    },
  ): Promise<AgencyAttachmentRequestResponseDto[]> {
    const requests = await this.agencyAttachmentRequestRepo.listForRequester(requesterUserId, filters);
    return Promise.all(requests.map((request) => this.buildAttachmentRequestResponse(request)));
  }

  async cancelOwnAttachmentRequest(
    requestId: string,
    requesterUserId: string,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    const request = await this.agencyAttachmentRequestRepo.findById(requestId);
    if (!request) {
      throw new NotFoundException(`Demande ${requestId} introuvable`);
    }

    if (request.requesterUserId !== requesterUserId) {
      throw new ForbiddenException('Vous ne pouvez annuler que vos propres demandes');
    }

    if (request.status !== AgencyAttachmentRequestStatusDto.PENDING) {
      throw new ConflictException("Seules les demandes en attente peuvent etre annulees");
    }

    const cancelled = await this.agencyAttachmentRequestRepo.updateStatus(
      requestId,
      AgencyAttachmentRequestStatusDto.CANCELLED,
    );

    if (!cancelled) {
      throw new NotFoundException(`Demande ${requestId} introuvable`);
    }

    return this.buildAttachmentRequestResponse(cancelled);
  }

  async listAgencyAttachmentRequests(
    ownerId: string,
    filters?: {
      actorType?: AgencyAttachmentActorTypeDto;
      status?: AgencyAttachmentRequestStatusDto;
    },
  ): Promise<AgencyAttachmentRequestResponseDto[]> {
    const agency = await this.findByOwnerId(ownerId);
    const requests = await this.agencyAttachmentRequestRepo.listForAgency(agency.id, filters);
    return Promise.all(requests.map((request) => this.buildAttachmentRequestResponse(request)));
  }

  async approveAgencyAttachmentRequest(
    ownerId: string,
    requestId: string,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    const agency = await this.findByOwnerId(ownerId);
    const request = await this.agencyAttachmentRequestRepo.findById(requestId);

    if (!request) {
      throw new NotFoundException(`Demande ${requestId} introuvable`);
    }

    if (request.agencyId !== agency.id) {
      throw new ForbiddenException('Vous ne pouvez traiter que les demandes de votre agence');
    }

    if (request.status !== AgencyAttachmentRequestStatusDto.PENDING) {
      throw new ConflictException("Cette demande n'est plus en attente");
    }

    await this.ensureActorNotAlreadyAttached(request.actorType as AgencyAttachmentActorTypeDto, request.actorId);

    if (request.actorType === AgencyAttachmentActorTypeDto.TRANSPORTER) {
      await this.addTransporter(agency.id, request.actorId);
    } else {
      await this.addRelayPoint(agency.id, request.actorId);
    }

    const approved = await this.agencyAttachmentRequestRepo.updateStatus(
      request.id,
      AgencyAttachmentRequestStatusDto.APPROVED,
      {
        reviewedByUserId: ownerId,
        reviewedAt: new Date(),
      },
    );

    await this.agencyAttachmentRequestRepo.rejectOtherPendingForActor(
      request.actorType,
      request.actorId,
      request.id,
      ownerId,
      'Acteur deja rattache a une autre agence',
    );

    if (!approved) {
      throw new NotFoundException(`Demande ${requestId} introuvable`);
    }

    const response = await this.buildAttachmentRequestResponse(approved);

    await this.kafkaProducer.emit(
      KAFKA_EVENTS['logistics-service'].AGENCY_ATTACHMENT_REQUEST_APPROVED,
      {
        requestId: response.id,
        agencyId: response.agencyId,
        agencyName: response.agencyName,
        actorType: response.actorType as 'TRANSPORTER' | 'RELAY_POINT',
        actorId: response.actorId,
        actorName: response.actorName,
        requesterUserId: response.requesterUserId,
        reviewedAt: (response.reviewedAt ?? new Date()).toISOString(),
      } satisfies AgencyAttachmentRequestApprovedEventPayload,
    );

    return response;
  }

  async rejectAgencyAttachmentRequest(
    ownerId: string,
    requestId: string,
    dto?: ReviewAgencyAttachmentRequestDto,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    const agency = await this.findByOwnerId(ownerId);
    const request = await this.agencyAttachmentRequestRepo.findById(requestId);

    if (!request) {
      throw new NotFoundException(`Demande ${requestId} introuvable`);
    }

    if (request.agencyId !== agency.id) {
      throw new ForbiddenException('Vous ne pouvez traiter que les demandes de votre agence');
    }

    if (request.status !== AgencyAttachmentRequestStatusDto.PENDING) {
      throw new ConflictException("Cette demande n'est plus en attente");
    }

    const rejected = await this.agencyAttachmentRequestRepo.updateStatus(
      request.id,
      AgencyAttachmentRequestStatusDto.REJECTED,
      {
        reviewedByUserId: ownerId,
        rejectionReason: dto?.reason?.trim() || null,
        reviewedAt: new Date(),
      },
    );

    if (!rejected) {
      throw new NotFoundException(`Demande ${requestId} introuvable`);
    }

    const response = await this.buildAttachmentRequestResponse(rejected);

    await this.kafkaProducer.emit(
      KAFKA_EVENTS['logistics-service'].AGENCY_ATTACHMENT_REQUEST_REJECTED,
      {
        requestId: response.id,
        agencyId: response.agencyId,
        agencyName: response.agencyName,
        actorType: response.actorType as 'TRANSPORTER' | 'RELAY_POINT',
        actorId: response.actorId,
        actorName: response.actorName,
        requesterUserId: response.requesterUserId,
        reviewedAt: (response.reviewedAt ?? new Date()).toISOString(),
        rejectionReason: response.rejectionReason,
      } satisfies AgencyAttachmentRequestRejectedEventPayload,
    );

    return response;
  }

  /**
   * Mettre à jour une agence
   */
  async update(id: string, updateAgencyDto: UpdateAgencyDto): Promise<Agency> {
    const existingAgency = await this.findById(id);
    this.validateDtoSnapshot(CreateAgencyDto, {
      ownerId: existingAgency.ownerId,
      name: updateAgencyDto.name ?? existingAgency.name,
      description: updateAgencyDto.description ?? existingAgency.description,
      phoneNumber: updateAgencyDto.phoneNumber ?? existingAgency.phoneNumber,
      email: updateAgencyDto.email ?? existingAgency.email,
      address: updateAgencyDto.address ?? existingAgency.address,
      city: updateAgencyDto.city ?? existingAgency.city,
      licenseNumber: updateAgencyDto.licenseNumber ?? existingAgency.licenseNumber,
      metadata: updateAgencyDto.metadata ?? existingAgency.metadata,
      isActive: updateAgencyDto.isActive ?? existingAgency.isActive,
      kycStatus: updateAgencyDto.kycStatus ?? existingAgency.kycStatus,
    });

    try {
      const updated = await this.agencyRepo.update(id, updateAgencyDto);
      if (!updated) {
        throw new NotFoundException(`Impossible de mettre à jour l'agence ${id}`);
      }
      if (existingAgency.kycStatus !== 'exempt' && updated.kycStatus === 'exempt') {
        await this.applyAgencyKycInheritanceToAllActors(id);
      }
      this.logger.info('Agency updated successfully', { agencyId: id });
      return updated;
    } catch (error) {
      this.logger.error('Failed to update agency',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId: id }
      );
      throw new BadRequestException('Impossible de mettre à jour l\'agence');
    }
  }

  /**
   * Activer/Désactiver une agence
   */
  async setActive(id: string, isActive: boolean): Promise<Agency> {
    await this.findById(id);

    const updated = await this.agencyRepo.setActive(id, isActive);
    if (!updated) {
      throw new NotFoundException(`Impossible de modifier le statut de l'agence ${id}`);
    }

    this.logger.info('Agency status updated', { agencyId: id, isActive });
    return updated;
  }

  /**
   * Supprimer une agence
   * ⚠️ CASCADE: Supprime aussi les associations et tarifs
   */
  async delete(id: string): Promise<void> {
    await this.findById(id);

    const deleted = await this.agencyRepo.delete(id);
    if (!deleted) {
      throw new NotFoundException(`Impossible de supprimer l'agence ${id}`);
    }

    this.logger.info('Agency deleted successfully', { agencyId: id, agencyName: deleted.name });
  }

  /**
   * Ajouter un transporteur à une agence
   * Validation: Le transporteur ne doit pas déjà appartenir à une autre agence
   */
  async addTransporter(agencyId: string, transporterId: string): Promise<void> {
    await this.findById(agencyId);

    // Vérifier si le transporteur appartient déjà à une agence
    const existingAgencyId = await this.agencyRepo.findAgencyByTransporterId(transporterId);
    if (existingAgencyId) {
      if (existingAgencyId === agencyId) {
        throw new ConflictException(`Le transporteur ${transporterId} appartient déjà à cette agence`);
      }
      throw new ConflictException(
        `Le transporteur ${transporterId} appartient déjà à une autre agence (${existingAgencyId}). ` +
        `Un transporteur ne peut appartenir qu'à une seule agence à la fois.`
      );
    }

    try {
      await this.agencyRepo.addTransporter(agencyId, transporterId);
      await this.applyAgencyKycInheritance(agencyId, 'TRANSPORTER', transporterId);
      const transporter = await this.transporterRepo.findById(transporterId);
      if (transporter) {
        await this.userRoleSyncService.ensureRole(transporter.representantId, 'transporter');
      }
      this.logger.info('Transporter added to agency', { agencyId, transporterId });
    } catch (error) {
      this.logger.error('Failed to add transporter to agency',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, transporterId }
      );
      throw new BadRequestException('Impossible d\'ajouter le transporteur à l\'agence');
    }
  }

  /**
   * Retirer un transporteur d'une agence
   */
  async removeTransporter(agencyId: string, transporterId: string): Promise<void> {
    await this.findById(agencyId);

    try {
      await this.agencyRepo.removeTransporter(agencyId, transporterId);
      this.logger.info('Transporter removed from agency', { agencyId, transporterId });
    } catch (error) {
      this.logger.error('Failed to remove transporter from agency',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, transporterId }
      );
      throw new BadRequestException('Impossible de retirer le transporteur de l\'agence');
    }
  }

  /**
   * Lister les transporteurs d'une agence avec détails complets
   */
  async getTransportersWithDetails(agencyId: string, ownerId: string) {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    const transporterIds = await this.agencyRepo.findTransportersByAgencyId(agencyId);

    if (!transporterIds || transporterIds.length === 0) {
      return [];
    }

    // Récupérer tous les transporteurs en une seule requête (évite N+1)
    const transporters = await this.transporterRepo.findByIds(transporterIds);
    return transporters || [];
  }

  /**
   * Ajouter un point relais à une agence
   * Validation: Le point relais ne doit pas déjà appartenir à une autre agence
   */
  async addRelayPoint(agencyId: string, relayPointId: string): Promise<void> {
    await this.findById(agencyId);

    // Vérifier si le point relais appartient déjà à une agence
    const existingAgencyId = await this.agencyRepo.findAgencyByRelayPointId(relayPointId);
    if (existingAgencyId) {
      if (existingAgencyId === agencyId) {
        throw new ConflictException(`Le point relais ${relayPointId} appartient déjà à cette agence`);
      }
      throw new ConflictException(
        `Le point relais ${relayPointId} appartient déjà à une autre agence (${existingAgencyId}). ` +
        `Un point relais ne peut appartenir qu'à une seule agence à la fois.`
      );
    }

    try {
      await this.agencyRepo.addRelayPoint(agencyId, relayPointId);
      await this.applyAgencyKycInheritance(agencyId, 'RELAY_POINT', relayPointId);
      const relayPoint = await this.relayPointRepo.findById(relayPointId);
      if (relayPoint) {
        await this.userRoleSyncService.ensureRole(relayPoint.representantId, 'relay_point_representative');
      }
      this.logger.info('Relay point added to agency', { agencyId, relayPointId });
    } catch (error) {
      this.logger.error('Failed to add relay point to agency',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, relayPointId }
      );
      throw new BadRequestException('Impossible d\'ajouter le point relais à l\'agence');
    }
  }

  /**
   * Retirer un point relais d'une agence
   */
  async removeRelayPoint(agencyId: string, relayPointId: string): Promise<void> {
    await this.findById(agencyId);

    try {
      await this.agencyRepo.removeRelayPoint(agencyId, relayPointId);
      this.logger.info('Relay point removed from agency', { agencyId, relayPointId });
    } catch (error) {
      this.logger.error('Failed to remove relay point from agency',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, relayPointId }
      );
      throw new BadRequestException('Impossible de retirer le point relais de l\'agence');
    }
  }

  /**
   * Lister les points relais d'une agence avec détails complets.
   * Filtre et limite en BD. Optionnel: q (recherche par nom, ILIKE), limit (max résultats).
   */
  async getRelayPointsWithDetails(
    agencyId: string,
    ownerId: string,
    options?: { q?: string; limit?: number }
  ): Promise<RelayPoint[]> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    return this.agencyRepo.findRelayPointsByAgencyIdWithSearch(agencyId, options);
  }

  async getAgencyDeliverySummaries(
    agencyId: string,
    ownerId: string,
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    const [transporterIds, relayPointIds] = await Promise.all([
      this.agencyRepo.findTransportersByAgencyId(agencyId),
      this.agencyRepo.findRelayPointsByAgencyId(agencyId),
    ]);

    return this.deliveryService.getPackageSummariesByAgencyScope(
      transporterIds,
      relayPointIds,
      statusFilter || 'current',
    );
  }

  async getAgencyTransportTasks(agencyId: string, ownerId: string): Promise<any[]> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);
    return this.transportAssignmentService.getAgencyAssignableTransportTasks(agencyId);
  }

  async reassignAgencyDeliveryTransporter(
    agencyId: string,
    deliveryId: string,
    stepId: string,
    newTransporterId: string,
    ownerId: string,
  ): Promise<any> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    const step = await this.stepManagementService.findStepById(stepId);
    if (!step || step.deliveryId !== deliveryId) {
      throw new NotFoundException(`L'étape ${stepId} est introuvable pour la livraison ${deliveryId}`);
    }

    if (step.handlerType === 'RELAY_POINT' && step.recipientType === 'RELAY_POINT') {
      return this.transportAssignmentService.assignAgencyTransportTask({
        agencyId,
        deliveryId,
        stepId,
        transporterId: newTransporterId,
      });
    }

    const transporterIds = await this.agencyRepo.findTransportersByAgencyId(agencyId);
    if (!transporterIds.includes(newTransporterId)) {
      throw new BadRequestException('Le nouveau transporteur doit appartenir à votre agence');
    }

    if (step.status !== 'pending') {
      throw new BadRequestException(
        'Seules les étapes transport en attente peuvent être réaffectées',
      );
    }

    const handlerIsTransporter = step.handlerType === 'TRANSPORTER';
    const recipientIsTransporter = step.recipientType === 'TRANSPORTER';
    if (!handlerIsTransporter && !recipientIsTransporter) {
      throw new BadRequestException(
        'La réaffectation est réservée aux étapes impliquant un transporteur',
      );
    }

    const oldTransporterIds = [
      handlerIsTransporter ? step.handlerId : null,
      recipientIsTransporter ? step.recipientId : null,
    ].filter(Boolean) as string[];

    const oldTransporterInAgency = oldTransporterIds.some((id) => transporterIds.includes(id));
    if (!oldTransporterInAgency) {
      throw new ForbiddenException(
        'Cette étape ne dépend pas d’un transporteur de votre agence',
      );
    }

    const updatedStep = await this.stepManagementService.updateStep(stepId, {
      handlerId: handlerIsTransporter ? newTransporterId : step.handlerId,
      recipientId: recipientIsTransporter ? newTransporterId : step.recipientId,
    } as any);

    this.logger.info('Agency transporter reassigned on delivery step', {
      agencyId,
      deliveryId,
      stepId,
      previousTransporterIds: oldTransporterIds,
      newTransporterId,
      ownerId,
    });

    return {
      deliveryId,
      stepId,
      previousTransporterIds: oldTransporterIds,
      newTransporterId,
      updatedStep,
    };
  }

  /**
   * Créer un transporteur ET l'associer à une agence
   */
  async createAndAddTransporter(agencyId: string, dto: CreateTransporterDto, ownerId: string): Promise<Transporter> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    this.logger.info('Creating and adding transporter to agency', { agencyId, transporterData: dto, ownerId });

    try {
      // Créer le transporteur
      const newTransporter: NewTransporter = {
        representantId: dto.representantId,
        name: dto.name,
        type: dto.type,
        capacityWeightGrams: dto.capacityWeightGrams,
        capacityHeightCm: dto.capacityHeightCm,
        capacityWidthCm: dto.capacityWidthCm,
        zones: dto.zones,
        phoneNumber: dto.phoneNumber,
        email: dto.email,
        licenseNumber: dto.licenseNumber,
        vehicleInfo: dto.vehicleInfo,
        status: dto.status || 'LIBRE',
        currentLocation: dto.currentLocation,
        isAvailable: dto.isAvailable ?? true,
      };

      const transporter = await this.transporterRepo.create(newTransporter);
      this.logger.info('Transporter created', { transporterId: transporter.id });

      // Associer à l'agence
      await this.addTransporter(agencyId, transporter.id);

      this.logger.info('Transporter created and added to agency successfully', { agencyId, transporterId: transporter.id });
      return (await this.transporterRepo.findById(transporter.id))!;
    } catch (error) {
      this.logger.error('Failed to create and add transporter to agency',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, transporterData: dto }
      );
      throw new BadRequestException('Impossible de créer et ajouter le transporteur à l\'agence');
    }
  }

  /**
   * Mettre à jour un transporteur d'une agence
   */
  async updateTransporter(agencyId: string, transporterId: string, dto: UpdateTransporterDto, ownerId: string): Promise<Transporter> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    // Vérifier que le transporteur appartient à l'agence
    const transporterIds = await this.agencyRepo.findTransportersByAgencyId(agencyId);
    if (!transporterIds.includes(transporterId)) {
      throw new NotFoundException(`Le transporteur ${transporterId} n'appartient pas à l'agence ${agencyId}`);
    }

    const existingTransporter = await this.transporterRepo.findById(transporterId);
    if (!existingTransporter) {
      throw new NotFoundException(`Le transporteur ${transporterId} est introuvable`);
    }

    this.validateDtoSnapshot(CreateTransporterDto, {
      representantId: dto.representantId ?? existingTransporter.representantId,
      name: dto.name ?? existingTransporter.name,
      type: dto.type ?? existingTransporter.type,
      capacityWeightGrams: dto.capacityWeightGrams ?? existingTransporter.capacityWeightGrams,
      capacityHeightCm: dto.capacityHeightCm ?? existingTransporter.capacityHeightCm,
      capacityWidthCm: dto.capacityWidthCm ?? existingTransporter.capacityWidthCm,
      zones: dto.zones ?? existingTransporter.zones,
      phoneNumber: dto.phoneNumber ?? existingTransporter.phoneNumber,
      email: dto.email ?? existingTransporter.email,
      licenseNumber: dto.licenseNumber ?? existingTransporter.licenseNumber,
      vehicleInfo: dto.vehicleInfo ?? existingTransporter.vehicleInfo,
      status: dto.status ?? existingTransporter.status,
      currentLocation: dto.currentLocation ?? existingTransporter.currentLocation,
      isAvailable: dto.isAvailable ?? existingTransporter.isAvailable,
    });

    this.logger.info('Updating transporter', { agencyId, transporterId, updateData: dto });

    try {
      const updateData: Partial<NewTransporter> = {
        ...(dto.name && { name: dto.name }),
        ...(dto.type && { type: dto.type }),
        ...(dto.capacityWeightGrams !== undefined && { capacityWeightGrams: dto.capacityWeightGrams }),
        ...(dto.capacityHeightCm !== undefined && { capacityHeightCm: dto.capacityHeightCm }),
        ...(dto.capacityWidthCm !== undefined && { capacityWidthCm: dto.capacityWidthCm }),
        ...(dto.zones && { zones: dto.zones }),
        ...(dto.phoneNumber && { phoneNumber: dto.phoneNumber }),
        ...(dto.email && { email: dto.email }),
        ...(dto.licenseNumber && { licenseNumber: dto.licenseNumber }),
        ...(dto.vehicleInfo && { vehicleInfo: dto.vehicleInfo }),
        ...(dto.status && { status: dto.status }),
        ...(dto.currentLocation && { currentLocation: dto.currentLocation }),
        ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
      };

      const updated = await this.transporterRepo.update(transporterId, updateData);
      if (!updated) {
        throw new NotFoundException(`Impossible de mettre à jour le transporteur ${transporterId}`);
      }

      this.logger.info('Transporter updated successfully', { agencyId, transporterId });
      return (await this.transporterRepo.findById(transporterId))!;
    } catch (error) {
      this.logger.error('Failed to update transporter',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, transporterId }
      );
      throw new BadRequestException('Impossible de mettre à jour le transporteur');
    }
  }

  /**
   * Supprimer un transporteur ET le dissocier de l'agence
   */
  async deleteAndRemoveTransporter(agencyId: string, transporterId: string, ownerId: string): Promise<void> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    // Vérifier que le transporteur appartient à l'agence
    const transporterIds = await this.agencyRepo.findTransportersByAgencyId(agencyId);
    if (!transporterIds.includes(transporterId)) {
      throw new NotFoundException(`Le transporteur ${transporterId} n'appartient pas à l'agence ${agencyId}`);
    }

    this.logger.info('Deleting and removing transporter from agency', { agencyId, transporterId });

    const blockers: string[] = [];
    const deliveryStepRefs = await this.transporterRepo.countDeliveryStepReferences(transporterId);
    if (deliveryStepRefs > 0) {
      blockers.push(`Référencé dans ${deliveryStepRefs} étape(s) de livraison`);
    }

    if (blockers.length > 0) {
      throw new ConflictException({
        message: 'Suppression du transporteur impossible',
        blockers,
      });
    }

    await this.agencyRepo.removeTransporter(agencyId, transporterId);
    this.logger.info('Transporter removed from agency', { agencyId, transporterId });

    await this.transporterRepo.delete(transporterId);
    this.logger.info('Transporter deleted successfully', { agencyId, transporterId });
  }

  /**
   * Créer un point relais ET l'associer à une agence
   */
  async createAndAddRelayPoint(agencyId: string, dto: CreateRelayPointDto, ownerId: string): Promise<RelayPoint> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    this.logger.info('Creating and adding relay point to agency', { agencyId, relayPointData: dto, ownerId });

    try {
      // Créer le point relais
      const newRelayPoint: NewRelayPoint = {
        representantId: dto.representantId,
        name: dto.name,
        address: dto.address,
        city: dto.city,
        latitude: dto.latitude || '',
        longitude: dto.longitude || '',
        capacityWeightGrams: dto.capacityWeightGrams,
        capacityHeightCm: dto.capacityHeightCm,
        capacityWidthCm: dto.capacityWidthCm,
        contactPerson: dto.contactPerson,
        contactPhone: dto.contactPhone,
        contactEmail: dto.contactEmail,
        openingHours: dto.openingHours,
        specialInstructions: dto.specialInstructions,
        status: 'active',
      };

      const relayPoint = await this.relayPointRepo.create(newRelayPoint);
      this.logger.info('Relay point created', { relayPointId: relayPoint.id });

      // Associer à l'agence
      await this.addRelayPoint(agencyId, relayPoint.id);

      this.logger.info('Relay point created and added to agency successfully', { agencyId, relayPointId: relayPoint.id });
      return (await this.relayPointRepo.findById(relayPoint.id))!;
    } catch (error) {
      this.logger.error('Failed to create and add relay point to agency',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, relayPointData: dto }
      );
      throw new BadRequestException('Impossible de créer et ajouter le point relais à l\'agence');
    }
  }

  /**
   * Mettre à jour un point relais d'une agence
   */
  async updateRelayPoint(agencyId: string, relayPointId: string, dto: UpdateRelayPointDto, ownerId: string): Promise<RelayPoint> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    // Vérifier que le point relais appartient à l'agence
    const relayPointIds = await this.agencyRepo.findRelayPointsByAgencyId(agencyId);
    if (!relayPointIds.includes(relayPointId)) {
      throw new NotFoundException(`Le point relais ${relayPointId} n'appartient pas à l'agence ${agencyId}`);
    }

    const existingRelayPoint = await this.relayPointRepo.findById(relayPointId);
    if (!existingRelayPoint) {
      throw new NotFoundException(`Le point relais ${relayPointId} est introuvable`);
    }

    this.validateDtoSnapshot(CreateRelayPointDto, {
      representantId: dto.representantId ?? existingRelayPoint.representantId,
      name: dto.name ?? existingRelayPoint.name,
      address: dto.address ?? existingRelayPoint.address,
      city: dto.city ?? existingRelayPoint.city,
      latitude: dto.latitude ?? existingRelayPoint.latitude,
      longitude: dto.longitude ?? existingRelayPoint.longitude,
      capacityWeightGrams: dto.capacityWeightGrams ?? existingRelayPoint.capacityWeightGrams,
      capacityHeightCm: dto.capacityHeightCm ?? existingRelayPoint.capacityHeightCm,
      capacityWidthCm: dto.capacityWidthCm ?? existingRelayPoint.capacityWidthCm,
      contactPerson: dto.contactPerson ?? existingRelayPoint.contactPerson,
      contactPhone: dto.contactPhone ?? existingRelayPoint.contactPhone,
      contactEmail: dto.contactEmail ?? existingRelayPoint.contactEmail,
      openingHours: dto.openingHours ?? existingRelayPoint.openingHours,
      specialInstructions: dto.specialInstructions ?? existingRelayPoint.specialInstructions,
    });

    this.logger.info('Updating relay point', { agencyId, relayPointId, updateData: dto });

    try {
      const updateData: Partial<NewRelayPoint> = {
        ...(dto.representantId && { representantId: dto.representantId }),
        ...(dto.name && { name: dto.name }),
        ...(dto.address && { address: dto.address }),
        ...(dto.city && { city: dto.city }),
        ...(dto.latitude && { latitude: dto.latitude }),
        ...(dto.longitude && { longitude: dto.longitude }),
        ...(dto.capacityWeightGrams !== undefined && { capacityWeightGrams: dto.capacityWeightGrams }),
        ...(dto.capacityHeightCm !== undefined && { capacityHeightCm: dto.capacityHeightCm }),
        ...(dto.capacityWidthCm !== undefined && { capacityWidthCm: dto.capacityWidthCm }),
        ...(dto.contactPerson && { contactPerson: dto.contactPerson }),
        ...(dto.contactPhone && { contactPhone: dto.contactPhone }),
        ...(dto.contactEmail && { contactEmail: dto.contactEmail }),
        ...(dto.status && { status: dto.status }),
        ...(dto.openingHours && { openingHours: dto.openingHours }),
        ...(dto.specialInstructions && { specialInstructions: dto.specialInstructions }),
      };

      const updated = await this.relayPointRepo.update(relayPointId, updateData);
      if (!updated) {
        throw new NotFoundException(`Impossible de mettre à jour le point relais ${relayPointId}`);
      }

      this.logger.info('Relay point updated successfully', { agencyId, relayPointId });
      return (await this.relayPointRepo.findById(relayPointId))!;
    } catch (error) {
      this.logger.error('Failed to update relay point',
        error instanceof Error ? error : new Error(String(error)),
        { agencyId, relayPointId }
      );
      throw new BadRequestException('Impossible de mettre à jour le point relais');
    }
  }

  /**
   * Supprimer un point relais ET le dissocier de l'agence
   */
  async deleteAndRemoveRelayPoint(agencyId: string, relayPointId: string, ownerId: string): Promise<void> {
    await this.ensureAgencyOperationalForOwner(agencyId, ownerId);

    // Vérifier que le point relais appartient à l'agence
    const relayPointIds = await this.agencyRepo.findRelayPointsByAgencyId(agencyId);
    if (!relayPointIds.includes(relayPointId)) {
      throw new NotFoundException(`Le point relais ${relayPointId} n'appartient pas à l'agence ${agencyId}`);
    }

    this.logger.info('Deleting and removing relay point from agency', { agencyId, relayPointId });

    const blockers: string[] = [];
    const packageRefs = await this.relayPointRepo.countPackageReferences(relayPointId);
    if (packageRefs > 0) {
      blockers.push(`Référencé par ${packageRefs} colis`);
    }

    const deliveryStepRefs = await this.relayPointRepo.countDeliveryStepReferences(relayPointId);
    if (deliveryStepRefs > 0) {
      blockers.push(`Référencé dans ${deliveryStepRefs} étape(s) de livraison`);
    }

    if (blockers.length > 0) {
      throw new ConflictException({
        message: 'Suppression du point relais impossible',
        blockers,
      });
    }

    await this.agencyRepo.removeRelayPoint(agencyId, relayPointId);
    this.logger.info('Relay point removed from agency', { agencyId, relayPointId });

    await this.relayPointRepo.delete(relayPointId);
    this.logger.info('Relay point deleted successfully', { agencyId, relayPointId });
  }

  /**
   * Enregistrer une nouvelle agence (pour agency_owner)
   * L'utilisateur connecté devient automatiquement le propriétaire
   */
  async register(ownerId: string, dto: RegisterAgencyDto): Promise<Agency> {
    this.logger.info('Registering new agency', { ownerId, agencyData: dto });

    // Vérifier si le user a déjà une agence
    const existingAgency = await this.agencyRepo.findByOwnerId(ownerId);
    if (existingAgency) {
      throw new ConflictException(
        `Vous possédez déjà une agence (${existingAgency.name}). ` +
        `Un agency_owner ne peut gérer qu'une seule agence.`
      );
    }

    try {
      const createDto: NewAgency = {
        ownerId,
        name: dto.name,
        description: dto.description,
        phoneNumber: dto.phoneNumber,
        email: dto.email,
        address: dto.address,
        city: dto.city,
        licenseNumber: dto.licenseNumber,
        metadata: dto.metadata,
        isActive: true,
        kycStatus: KycStatusDto.PENDING,
        invitationCode: null,
      };

      const newAgency = await this.agencyRepo.create(createDto);
      await this.userRoleSyncService.ensureRole(ownerId, 'agency_owner');
      this.logger.info('Agency registered successfully', { agencyId: newAgency.id, ownerId, name: newAgency.name });
      return newAgency;
    } catch (error) {
      this.logger.error('Failed to register agency',
        error instanceof Error ? error : new Error(String(error)),
        { ownerId, agencyData: dto }
      );
      throw new BadRequestException('Impossible d\'enregistrer l\'agence. Vérifiez les données fournies.');
    }
  }
}
