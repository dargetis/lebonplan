import { Injectable, Inject } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { DeliveryRepositoryService } from '../repositories/delivery.repository';
import { DeliveryStepRepositoryService, StepHistoryItem } from '../repositories/delivery-step.repository';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
// Suppression des imports DB - on utilise maintenant les repositories
import { DeliveryStep } from '../database/schema';

export interface TrackingEvent {
  step: string;
  status: string;
  timestamp: Date;
  location?: string;
  scannerId?: string;
  scannerRole?: string;
  estimatedNext?: Date | null;
}

export interface PackageTracking {
  packageId: string;
  trackingCode: string;
  currentStatus: string;
  currentLocation?: string;
  estimatedDelivery?: Date;
  events: TrackingEvent[];
  lastUpdate: Date;
}

export interface DeliveryProgress {
  totalSteps: number;
  completedSteps: number;
  progressPercentage: number;
  currentStepDescription?: string;
  nextStepDescription?: string;
}

// Interface StepHistoryItem déplacée vers delivery-step.repository.ts

@Injectable()
export class TrackingService {
  constructor(
    private readonly packageRepo: PackageRepositoryService,
    private readonly deliveryRepo: DeliveryRepositoryService,
    private readonly deliveryStepRepo: DeliveryStepRepositoryService,
    private readonly logger: LoggerService,
    private readonly kafkaProducer: KafkaProducerService
  ) {}

  /**
   * Get complete tracking information for a package using Pure LinkedList
   */
  async getPackageTracking(trackingCode: string): Promise<PackageTracking | null> {
    this.logger.info('Getting package tracking via Pure LinkedList', { trackingCode });
    
    const packageData = await this.packageRepo.findByCode(trackingCode);
    if (!packageData) {
      this.logger.warn('Package not found for tracking', { trackingCode });
      return null;
    }

    // Trouver la delivery associée
    const delivery = await this.deliveryRepo.findByPackageId(packageData.id);
    if (!delivery) {
      this.logger.warn('No delivery found for package', { packageId: packageData.id });
      return {
        packageId: packageData.id,
        trackingCode: packageData.code,
        currentStatus: packageData.status,
        events: [{
          step: 'package_created',
          status: packageData.status,
          timestamp: packageData.createdAt
        }],
        lastUpdate: packageData.updatedAt
      };
    }

    // delivery est maintenant directement assigné plus haut

    // Récupérer l'historique complet via CTE récursive
    const stepHistory = await this.deliveryStepRepo.getStepHistoryForTracking(delivery.id);
    
    // Construire les événements de tracking
    const events: TrackingEvent[] = stepHistory.map(step => ({
      step: this.generateStepName(step),
      status: step.status,
      timestamp: step.startedAt || step.completedAt || packageData.createdAt,
      location: step.customLocation || this.getLocationFromStep(step),
      scannerId: step.handlerId,
      scannerRole: step.handlerType,
      estimatedNext: step.status === 'active' ? null : undefined // TODO: Implémenter l'estimation async séparément
    }));

    // Ajouter l'événement de création du package si pas d'étapes
    if (events.length === 0) {
      events.push({
        step: 'package_created',
        status: packageData.status,
        timestamp: packageData.createdAt
      });
    }

    // Calculer la position actuelle et la livraison estimée
    const deliveryProgress = await this.getDeliveryProgress(delivery.id);
    const estimatedDelivery = await this.calculateEstimatedDelivery(delivery.id);
    const currentLocation = await this.getCurrentLocation(delivery.id);

    this.logger.info('Package tracking retrieved via LinkedList', { 
      packageId: packageData.id,
      deliveryId: delivery.id,
      totalSteps: stepHistory.length,
      progress: deliveryProgress.progressPercentage 
    });

    return {
      packageId: packageData.id,
      trackingCode: packageData.code,
      currentStatus: this.mapDeliveryStatusToPackageStatus(delivery.status),
      currentLocation,
      estimatedDelivery: estimatedDelivery || undefined,
      events,
      lastUpdate: packageData.updatedAt
    };
  }

  // Méthode updatePackageStatus supprimée - utiliser POST /packages/scan workflow

  /**
   * Calculer la progression d'une delivery via Pure LinkedList
   */
  async getDeliveryProgress(deliveryId: string): Promise<DeliveryProgress> {
    this.logger.info('Calculating delivery progress', { deliveryId });

    const stepHistory = await this.deliveryStepRepo.getStepHistoryForTracking(deliveryId);
    const totalSteps = stepHistory.length;
    const completedSteps = stepHistory.filter(step => step.status === 'completed').length;
    const progressPercentage = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

    const currentStep = stepHistory.find(step => step.status === 'active');
    const currentStepIndex = stepHistory.findIndex(step => step.status === 'active');
    const nextStep = currentStepIndex >= 0 && currentStepIndex < stepHistory.length - 1 
      ? stepHistory[currentStepIndex + 1] 
      : null;

    return {
      totalSteps,
      completedSteps,
      progressPercentage,
      currentStepDescription: currentStep?.description,
      nextStepDescription: nextStep?.description
    };
  }

  // Méthode getStepHistory déplacée vers DeliveryStepRepositoryService.getStepHistoryForTracking()

  /**
   * Calculer l'estimation de livraison basée sur les étapes restantes
   */
  async calculateEstimatedDelivery(deliveryId: string): Promise<Date | null> {
    this.logger.info('Calculating estimated delivery for delivery', { deliveryId });

    const stepHistory = await this.deliveryStepRepo.getStepHistoryForTracking(deliveryId);
    const remainingSteps = stepHistory.filter(step => step.status === 'pending' || step.status === 'active');

    if (remainingSteps.length === 0) {
      // Toutes les étapes terminées
      return null;
    }

    const now = new Date();
    let estimatedHours = 0;

    // Calculer le temps estimé basé sur le type d'étapes restantes
    for (const step of remainingSteps) {
      estimatedHours += this.getEstimatedHoursForStepType(step.handlerType, step.recipientType);
    }

    const estimated = new Date(now.getTime() + (estimatedHours * 60 * 60 * 1000));

    // Éviter les weekends pour les livraisons business
    if (estimated.getDay() === 0) { 
      estimated.setDate(estimated.getDate() + 1);
    } else if (estimated.getDay() === 6) { 
      estimated.setDate(estimated.getDate() + 2);
    }

    this.logger.info('Estimated delivery calculated', { 
      deliveryId, 
      remainingSteps: remainingSteps.length,
      estimatedHours,
      estimatedDate: estimated
    });

    return estimated;
  }

  /**
   * Obtenir l'étape courante d'une delivery
   */
  async getCurrentStep(deliveryId: string): Promise<StepHistoryItem | null> {
    const stepHistory = await this.deliveryStepRepo.getStepHistoryForTracking(deliveryId);
    return stepHistory.find(step => step.status === 'active') || null;
  }

  /**
   * Search packages by seller or buyer
   */
  async getPackagesByUser(criteria: {
    sellerId?: string;
    buyerId?: string;
  }): Promise<PackageTracking[]> {
    const trackings: PackageTracking[] = [];
    
    if (criteria.sellerId) {
      const packages = await this.packageRepo.findBySellerId(criteria.sellerId);
      for (const pkg of packages) {
        const tracking = await this.getPackageTracking(pkg.code);
        if (tracking) {
          trackings.push(tracking);
        }
      }
    }
    
    if (criteria.buyerId) {
      const packages = await this.packageRepo.findByBuyerId(criteria.buyerId);
      for (const pkg of packages) {
        const tracking = await this.getPackageTracking(pkg.code);
        if (tracking) {
          trackings.push(tracking);
        }
      }
    }

    return trackings;
  }

  /**
   * Méthodes utilitaires pour le refactoring TrackingService
   */

  private generateStepName(step: StepHistoryItem): string {
    const actionMap: Record<string, string> = {
      'SELLER-RELAY_POINT': 'deposited_at_relay',
      'RELAY_POINT-TRANSPORTER': 'picked_up_by_transporter',
      'TRANSPORTER-RELAY_POINT': 'delivered_to_relay',
      'RELAY_POINT-BUYER': 'picked_up_by_buyer'
    };

    const key = `${step.handlerType}-${step.recipientType}`;
    return actionMap[key] || `${step.handlerType.toLowerCase()}_to_${step.recipientType.toLowerCase()}`;
  }

  private getLocationFromStep(step: StepHistoryItem): string | undefined {
    if (step.customLocation) {
      return step.customLocation;
    }
    
    if (step.recipientType === 'RELAY_POINT' && step.relayPointId) {
      return `Point Relais ${step.relayPointId}`;
    }

    return `${step.handlerType} → ${step.recipientType}`;
  }

  private async calculateStepEstimation(step: StepHistoryItem): Promise<Date | undefined> {
    const hours = this.getEstimatedHoursForStepType(step.handlerType, step.recipientType);
    const now = new Date();
    return new Date(now.getTime() + (hours * 60 * 60 * 1000));
  }

  private getEstimatedHoursForStepType(handlerType: string, recipientType: string): number {
    const estimationMap: Record<string, number> = {
      'SELLER-RELAY_POINT': 24,      // Vendeur dépose sous 24h
      'RELAY_POINT-TRANSPORTER': 6,  // Transporteur récupère sous 6h
      'TRANSPORTER-RELAY_POINT': 12, // Transport sous 12h
      'RELAY_POINT-BUYER': 48        // Acheteur récupère sous 48h
    };

    const key = `${handlerType}-${recipientType}`;
    return estimationMap[key] || 8; // 8h par défaut
  }

  private mapDeliveryStatusToPackageStatus(deliveryStatus: string): string {
    const statusMap: Record<string, string> = {
      'pending': 'CREATED',
      'in_progress': 'IN_TRANSIT',
      'completed': 'DELIVERED',
      'failed': 'RETURNED',
      'cancelled': 'RETURNED'
    };

    return statusMap[deliveryStatus] || 'CREATED';
  }

  private async getCurrentLocation(deliveryId: string): Promise<string | undefined> {
    const currentStep = await this.getCurrentStep(deliveryId);
    
    if (!currentStep) {
      return undefined;
    }

    return this.getLocationFromStep(currentStep);
  }

  private getPackageStatusFromStep(step: string): 'CREATED' | 'DEPOSITED' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED' | null {
    const statusMap: Record<string, 'CREATED' | 'DEPOSITED' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED'> = {
      'deposited_at_relay': 'DEPOSITED',
      'picked_up_by_transporter': 'IN_TRANSIT',
      'delivered_to_relay': 'IN_TRANSIT',
      'picked_up_by_buyer': 'DELIVERED'
    };

    return statusMap[step] || null;
  }

  private getBaseDeliveryHours(status: string): number | null {
    const hoursMap: Record<string, number> = {
      'CREATED': 48,
      'DEPOSITED': 24, 
      'IN_TRANSIT': 12,
      'DELIVERED': 0,
      'RETURNED': 72
    };

    return hoursMap[status] || null;
  }
}