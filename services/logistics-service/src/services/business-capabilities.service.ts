import { Injectable } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { DeliveryRepositoryService } from '../repositories/delivery.repository';
import { RelayPointRepositoryService } from '../repositories/relay-point.repository';
import { TransporterRepositoryService } from '../repositories/transporter.repository';
import { LoggerService } from '@lebonplan/shared-logging';

export type BusinessCapability = 
  | 'SELLER' 
  | 'BUYER' 
  | 'RELAY_POINT_REPRESENTATIVE' 
  | 'TRANSPORTER'
  | 'ADMIN';

@Injectable()
export class BusinessCapabilitiesService {
  constructor(
    private readonly packageRepo: PackageRepositoryService,
    private readonly deliveryRepo: DeliveryRepositoryService,
    private readonly relayPointRepo: RelayPointRepositoryService,
    private readonly transporterRepo: TransporterRepositoryService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Détermine les capacités business d'un utilisateur pour une delivery donnée
   * basé UNIQUEMENT sur ownership dynamique via lookup DB
   * @param userId ID de l'utilisateur (du token @CurrentUser)
   * @param deliveryId ID de la delivery
   * @param isAdmin Si l'utilisateur est admin (bypass complet)
   * @returns Array des business capabilities accordées
   */
  async determineBusinessCapabilities(
    userId: string, 
    deliveryId: string,
    isAdmin: boolean = false
  ): Promise<BusinessCapability[]> {
    this.logger.info('Determining business capabilities', { userId, deliveryId, isAdmin });

    const capabilities: BusinessCapability[] = [];

    // Admin bypass : peut tout faire
    if (isAdmin) {
      capabilities.push('ADMIN');
      this.logger.info('Admin bypass - full capabilities granted', { userId, deliveryId });
      return capabilities;
    }

    try {
      // 1. Récupérer la delivery et le package associé
      const delivery = await this.deliveryRepo.findById(deliveryId);
      if (!delivery) {
        this.logger.warn('Delivery not found for capabilities check', { deliveryId });
        return capabilities;
      }

      const packageData = await this.packageRepo.findById(delivery.packageId);
      if (!packageData) {
        this.logger.warn('Package not found for capabilities check', { 
          deliveryId, 
          packageId: delivery.packageId 
        });
        return capabilities;
      }

      // 2. Vérifier SELLER capability
      if (packageData.sellerId === userId) {
        capabilities.push('SELLER');
        this.logger.debug('User has SELLER capability', { userId, deliveryId });
      }

      // 3. Vérifier BUYER capability
      if (packageData.buyerId === userId) {
        capabilities.push('BUYER');
        this.logger.debug('User has BUYER capability', { userId, deliveryId });
      }

      // 4. Vérifier TRANSPORTER capability
      // 4a. Vérifier si l'utilisateur est représentant d'un transporteur
      const userTransporters = await this.transporterRepo.findByRepresentantId(userId);
      if (userTransporters.length > 0) {
        capabilities.push('TRANSPORTER');
        this.logger.debug('User has TRANSPORTER capability (transporter representative)', { 
          userId, 
          deliveryId,
          transporterCount: userTransporters.length 
        });
      }
      
      // 4b. Ou vérifier si l'utilisateur est acteur dans des steps avec handlerType/recipientType = 'TRANSPORTER'
      const userSteps = await this.deliveryRepo.findStepsByActorUserId(deliveryId, userId);
      const transporterSteps = userSteps.filter(step => 
        step.handlerType === 'TRANSPORTER' || step.recipientType === 'TRANSPORTER'
      );
      if (transporterSteps.length > 0 && !capabilities.includes('TRANSPORTER')) {
        capabilities.push('TRANSPORTER');
        this.logger.debug('User has TRANSPORTER capability (actor in TRANSPORTER steps)', { 
          userId, 
          deliveryId, 
          transporterStepsCount: transporterSteps.length,
          totalStepsCount: userSteps.length
        });
      }

      // 5. Vérifier RELAY_POINT_REPRESENTATIVE capability
      const userRelayPoints = await this.relayPointRepo.findByRepresentantId(userId);
      if (userRelayPoints.length > 0) {
        capabilities.push('RELAY_POINT_REPRESENTATIVE');
        this.logger.debug('User has RELAY_POINT_REPRESENTATIVE capability', { 
          userId, 
          deliveryId,
          relayPointCount: userRelayPoints.length 
        });
      }

      // Note: ADMIN capability sera déterminée via AuthPayload.role dans les endpoints

      this.logger.info('Business capabilities determined', { 
        userId, 
        deliveryId, 
        capabilities 
      });

      return capabilities;

    } catch (error) {
      this.logger.error('Failed to determine business capabilities',
        error instanceof Error ? error : new Error(String(error)),
        { userId, deliveryId }
      );
      return capabilities; // Retourner array vide en cas d'erreur
    }
  }

  /**
   * Vérifier si l'utilisateur a une capability spécifique pour une delivery
   * @param userId ID de l'utilisateur
   * @param deliveryId ID de la delivery
   * @param requiredCapability Capability requise
   * @returns true si l'utilisateur a la capability
   */
  async hasCapability(
    userId: string,
    deliveryId: string,
    requiredCapability: BusinessCapability
  ): Promise<boolean> {
    const capabilities = await this.determineBusinessCapabilities(userId, deliveryId);
    return capabilities.includes(requiredCapability);
  }

  /**
   * Vérifier si l'utilisateur a AU MOINS UNE des capabilities requises
   * @param userId ID de l'utilisateur
   * @param deliveryId ID de la delivery
   * @param requiredCapabilities Array des capabilities acceptées
   * @returns true si l'utilisateur a au moins une capability
   */
  async hasAnyCapability(
    userId: string,
    deliveryId: string,
    requiredCapabilities: BusinessCapability[]
  ): Promise<boolean> {
    const userCapabilities = await this.determineBusinessCapabilities(userId, deliveryId);
    return requiredCapabilities.some(required => userCapabilities.includes(required));
  }

  /**
   * Obtenir des détails sur les capabilities d'un utilisateur
   * Utile pour debugging et logs
   */
  async getCapabilityDetails(
    userId: string,
    deliveryId: string
  ): Promise<{
    capabilities: BusinessCapability[];
    details: {
      isSeller: boolean;
      isBuyer: boolean;
      isTransporter: boolean;
      isRelayPointRep: boolean;
      managedRelayPointsCount: number;
    };
  }> {
    const capabilities = await this.determineBusinessCapabilities(userId, deliveryId);
    
    const delivery = await this.deliveryRepo.findById(deliveryId);
    const packageData = delivery ? await this.packageRepo.findById(delivery.packageId) : null;
    const userRelayPoints = await this.relayPointRepo.findByRepresentantId(userId);
    
    // Check if user has TRANSPORTER role via delivery steps
    const userSteps = delivery ? await this.deliveryRepo.findStepsByActorUserId(deliveryId, userId) : [];
    const isTransporter = userSteps.some(step => 
      step.handlerType === 'TRANSPORTER' || step.recipientType === 'TRANSPORTER'
    );

    return {
      capabilities,
      details: {
        isSeller: packageData?.sellerId === userId,
        isBuyer: packageData?.buyerId === userId,
        isTransporter,
        isRelayPointRep: userRelayPoints.length > 0,
        managedRelayPointsCount: userRelayPoints.length
      }
    };
  }
}