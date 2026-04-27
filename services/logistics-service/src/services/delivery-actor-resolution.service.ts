import { Injectable } from '@nestjs/common';
import { TransporterRepository } from '../repositories/transporter.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { AgencyRepository } from '../repositories/agency.repository';
import { BusinessCapabilitiesService, BusinessCapability } from './business-capabilities.service';
import { HandlerType, AddStepDto } from '../dto/delivery-step.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { BadRequestException } from '@nestjs/common';

export interface ResolvedStepActors {
  handlerType: HandlerType;
  handlerId: string;
  recipientType: HandlerType;
  recipientId: string;
}

/**
 * Service unifié de résolution d'acteurs pour les étapes de livraison
 * RESPONSABILITÉ UNIQUE: Résoudre les IDs handler/recipient sans validation ni autorisation
 * Assume que toutes les validations ont été faites en amont
 */
@Injectable()
export class DeliveryActorResolutionService {
  constructor(
    private readonly transporterRepo: TransporterRepository,
    private readonly relayPointRepo: RelayPointRepository,
    private readonly agencyRepo: AgencyRepository,
    private readonly logger: LoggerService
  ) {}

  private async ensureAgencyOperationalForExemptActor(
    actorType: 'TRANSPORTER' | 'RELAY_POINT',
    actorId: string,
  ): Promise<void> {
    const agencyId =
      actorType === 'TRANSPORTER'
        ? await this.agencyRepo.findAgencyByTransporterId(actorId)
        : await this.agencyRepo.findAgencyByRelayPointId(actorId);

    if (!agencyId) {
      throw new BadRequestException([
        `${actorType === 'TRANSPORTER' ? 'Transporteur' : 'Point relais'} ${actorId} exempt sans agence opérationnelle`,
      ]);
    }

    const agency = await this.agencyRepo.findById(agencyId);
    const isAgencyOperational =
      agency?.isActive && (agency.kycStatus === 'approved' || agency.kycStatus === 'exempt');

    if (!isAgencyOperational) {
      throw new BadRequestException([
        `${actorType === 'TRANSPORTER' ? 'Transporteur' : 'Point relais'} ${actorId} rattaché à une agence non vérifiée`,
      ]);
    }
  }

  /**
   * Résout les acteurs handler et recipient pour une étape
   * ASSUME: Les données ont été validées en amont par StepValidationService
   */
  async resolveStepActors(
    userId: string,
    stepData: AddStepDto,
    capabilities: BusinessCapability[]
  ): Promise<ResolvedStepActors> {
    
    this.logger.info('Resolving step actors', {
      userId,
      hasExplicitHandler: !!(stepData.handlerType && stepData.handlerId),
      recipientType: stepData.recipientType,
      capabilities
    });

    // === HANDLER RESOLUTION ===
    let handlerType: HandlerType;
    let handlerId: string;

    if (stepData.handlerType && stepData.handlerId) {
      // Données explicites fournies (admin ou user avancé)
      handlerType = stepData.handlerType;
      handlerId = await this.resolveEntityId(
        stepData.handlerType,
        userId,
        stepData.handlerId
      );
      
      this.logger.info('Handler resolved explicitly', { handlerType, handlerId });
    } else {
      // Auto-assignment basé sur les capabilities
      // À ce stade, les capabilities ont été validées par StepValidationService
      if (capabilities.includes('TRANSPORTER')) {
        handlerType = HandlerType.TRANSPORTER;
        handlerId = await this.resolveEntityId(
          HandlerType.TRANSPORTER,
          userId
        );
        
        this.logger.info('Handler auto-assigned as TRANSPORTER', { handlerId });
      } else if (capabilities.includes('RELAY_POINT_REPRESENTATIVE')) {
        handlerType = HandlerType.RELAY_POINT;
        handlerId = await this.resolveEntityId(
          HandlerType.RELAY_POINT,
          userId
        );
        
        this.logger.info('Handler auto-assigned as RELAY_POINT', { handlerId });
      } else {
        // Ceci ne devrait jamais arriver si StepValidationService fait son job
        throw new Error('Invalid state: No valid capabilities for auto-assignment');
      }
    }

    // === RECIPIENT RESOLUTION ===
    const recipientType = stepData.recipientType;
    const recipientId = await this.resolveEntityId(
      stepData.recipientType,
      userId,
      stepData.recipientId
    );

    this.logger.info('Recipient resolved', { recipientType, recipientId });

    const result: ResolvedStepActors = {
      handlerType,
      handlerId,
      recipientType,
      recipientId
    };

    this.logger.info('Step actors resolution completed', result);
    return result;
  }

  /**
   * Résout l'entity ID basé sur le type et l'utilisateur
   * RESPONSABILITE: Resolution pure des IDs + vérification existence
   * TRANSPORTER: userId → transporterId via representantId
   * RELAY_POINT: userId → relayPointId via representantId  
   * SELLER/BUYER: userId direct
   */
  private async resolveEntityId(
    handlerType: HandlerType,
    userId: string,
    providedEntityId?: string
  ): Promise<string> {
    this.logger.info('Resolving entity ID', {
      handlerType,
      userId,
      providedEntityId
    });

    switch (handlerType) {
      case HandlerType.TRANSPORTER:
        if (providedEntityId) {
          // Vérifier SEULEMENT l'existence
          const transporter = await this.transporterRepo.findById(providedEntityId);
          if (!transporter) {
            throw new BadRequestException([`Transporteur ${providedEntityId} non trouvé`]);
          }
          if (!['approved', 'exempt'].includes(transporter.kycStatus)) {
            throw new BadRequestException([`Transporteur ${providedEntityId} non validé KYC`]);
          }
          if (transporter.kycStatus === 'exempt') {
            await this.ensureAgencyOperationalForExemptActor('TRANSPORTER', providedEntityId);
          }
          return providedEntityId;
        }

        // Auto-résolution : trouver le transporteur géré par cet utilisateur
        const transportersByUser = await this.transporterRepo.findEligibleByRepresentantId(userId);
        if (!transportersByUser || transportersByUser.length === 0) {
          throw new BadRequestException([`Aucun transporteur trouvé pour l'utilisateur ${userId}`]);
        }

        if (transportersByUser.length > 1) {
          throw new BadRequestException([
            `Utilisateur ${userId} gère ${transportersByUser.length} transporteurs. ` +
            `Veuillez spécifier explicitement transporterId dans handlerId.`
          ]);
        }

        const transporter = transportersByUser[0];
        this.logger.info('Auto-resolved transporter', {
          userId,
          transporterId: transporter.id
        });
        return transporter.id;

      case HandlerType.RELAY_POINT:
        if (providedEntityId) {
          // Vérifier SEULEMENT l'existence
          const relayPoint = await this.relayPointRepo.findById(providedEntityId);
          if (!relayPoint) {
            throw new BadRequestException([`Point relais ${providedEntityId} non trouvé`]);
          }
          if (!['approved', 'exempt'].includes(relayPoint.kycStatus)) {
            throw new BadRequestException([`Point relais ${providedEntityId} non validé KYC`]);
          }
          if (relayPoint.kycStatus === 'exempt') {
            await this.ensureAgencyOperationalForExemptActor('RELAY_POINT', providedEntityId);
          }
          return providedEntityId;
        }

        // Auto-résolution : trouver le relay point géré par cet utilisateur
        const relayPointsByUser = await this.relayPointRepo.findEligibleByRepresentantId(userId);
        if (!relayPointsByUser || relayPointsByUser.length === 0) {
          throw new BadRequestException([`Aucun point relais trouvé pour l'utilisateur ${userId}`]);
        }

        if (relayPointsByUser.length > 1) {
          throw new BadRequestException([
            `Utilisateur ${userId} gère ${relayPointsByUser.length} points relais. `,
            `Veuillez spécifier explicitement relayPointId dans handlerId.`
          ]);
        }

        const relayPoint = relayPointsByUser[0];
        this.logger.info('Auto-resolved relay point', {
          userId,
          relayPointId: relayPoint.id
        });
        return relayPoint.id;

      case HandlerType.SELLER:
      case HandlerType.BUYER:
        // ID utilisateur direct pour vendeurs/acheteurs
        return userId;

      default:
        throw new BadRequestException(`Type d'acteur non supporté: ${handlerType}`);
    }
  }
}
