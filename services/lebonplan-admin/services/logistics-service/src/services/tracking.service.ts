import { Injectable } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

export interface TrackingEvent {
  step: string;
  status: string;
  timestamp: Date;
  location?: string;
  scannerId?: string;
  scannerRole?: string;
  estimatedNext?: Date;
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

@Injectable()
export class TrackingService {
  constructor(
    private readonly packageRepo: PackageRepositoryService,
    private readonly logger: LoggerService,
    private readonly kafkaProducer: KafkaProducerService
  ) {}

  /**
   * Get complete tracking information for a package
   */
  async getPackageTracking(trackingCode: string): Promise<PackageTracking | null> {
    this.logger.info('Getting package tracking', { trackingCode });
    
    const packageData = await this.packageRepo.findByCode(trackingCode);
    if (!packageData) {
      this.logger.warn('Package not found for tracking', { trackingCode });
      return null;
    }

    const events: TrackingEvent[] = [];

    // Add package creation event
    events.push({
      step: 'package_created',
      status: packageData.status,
      timestamp: packageData.createdAt
    });

    this.logger.info('Package tracking retrieved', { 
      packageId: packageData.id,
      status: packageData.status 
    });

    return {
      packageId: packageData.id,
      trackingCode: packageData.code,
      currentStatus: packageData.status,
      events,
      lastUpdate: packageData.updatedAt
    };
  }

  /**
   * Add tracking event during scan
   */
  async updatePackageStatus(
    packageId: string,
    newStatus: 'CREATED' | 'DEPOSITED' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED',
    scannerId: string,
    scannerRole: string,
    location?: string
  ): Promise<void> {
    this.logger.info('Updating package status via tracking', {
      packageId,
      newStatus,
      scannerId,
      scannerRole
    });

    const updatedPackage = await this.packageRepo.updateStatus(packageId, newStatus);
    if (!updatedPackage) {
      throw new Error('Package not found');
    }

    // Publier événements Kafka basés sur le nouveau statut
    try {
      const eventPayload = {
        packageId: updatedPackage.id,
        trackingCode: updatedPackage.code,
        orderId: updatedPackage.orderId,
        sellerId: updatedPackage.sellerId,
        buyerId: updatedPackage.buyerId,
        status: newStatus,
        scannerId,
        scannerRole,
        location,
        timestamp: new Date()
      };

      // Publier événement générique de changement de statut
      await this.kafkaProducer.emit(KAFKA_EVENTS.PACKAGE_STATUS_UPDATED, eventPayload);
      this.logger.info('Package status updated event published', { 
        packageId, 
        trackingCode: updatedPackage.code, 
        status: newStatus 
      });

      // Publier aussi l'événement spécifique selon le statut
      if (newStatus === 'DEPOSITED') {
        await this.kafkaProducer.emit(KAFKA_EVENTS.PACKAGE_DEPOSITED, eventPayload);
      } else if (newStatus === 'IN_TRANSIT') {
        await this.kafkaProducer.emit(KAFKA_EVENTS.PACKAGE_IN_TRANSIT, eventPayload);
      } else if (newStatus === 'DELIVERED') {
        await this.kafkaProducer.emit(KAFKA_EVENTS.PACKAGE_DELIVERED, eventPayload);
      }
    } catch (error) {
      this.logger.error('Failed to publish package status event', { 
        errorMessage: error instanceof Error ? error.message : String(error), 
        packageId, 
        newStatus 
      });
      // Ne pas faire échouer l'opération principale
    }

    this.logger.info('Package status updated successfully', {
      packageId,
      oldStatus: updatedPackage.status,
      newStatus
    });
  }

  /**
   * Get estimated delivery time based on current status and location
   */
  async calculateEstimatedDelivery(packageId: string): Promise<Date | null> {
    const packageData = await this.packageRepo.findById(packageId);
    if (!packageData) {
      return null;
    }

    const baseHours = this.getBaseDeliveryHours(packageData.status);
    if (baseHours === null) {
      return null;
    }

    const now = new Date();
    const estimated = new Date(now.getTime() + (baseHours * 60 * 60 * 1000));

    // Skip weekends for business deliveries
    if (estimated.getDay() === 0) { 
      estimated.setDate(estimated.getDate() + 1);
    } else if (estimated.getDay() === 6) { 
      estimated.setDate(estimated.getDate() + 2);
    }

    return estimated;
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