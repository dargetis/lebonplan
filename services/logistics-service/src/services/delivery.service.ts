import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DeliveryRepository } from '../repositories/delivery.repository';
import { PackageRepository } from '../repositories/package.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { NewDelivery, Delivery } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';

@Injectable()
export class DeliveryService {
  constructor(
    private readonly deliveryRepo: DeliveryRepository,
    private readonly packageRepo: PackageRepository,
    private readonly transporterRepo: TransporterRepository,
    private readonly logger: LoggerService
  ) { }

  async createDelivery(packageId: string): Promise<Delivery> {
    this.logger.info('Creating delivery', { packageId });

    // Verify package exists
    const pkg = await this.packageRepo.findById(packageId);
    if (!pkg) {
      throw new NotFoundException(`Package with ID ${packageId} not found`);
    }

    // Check if delivery already exists for this package
    const existingDelivery = await this.deliveryRepo.findByPackageId(packageId);
    if (existingDelivery) {
      throw new BadRequestException(`Delivery already exists for package ${packageId}`);
    }

    const deliveryData: NewDelivery = {
      packageId,
      status: 'pending',
      estimatedEnd: this.calculateEstimatedDeliveryTime()
    };

    const newDelivery = await this.deliveryRepo.create(deliveryData);

    this.logger.info('Delivery created successfully', {
      deliveryId: newDelivery.id,
      packageId
    });

    return newDelivery;
  }

  async getDeliveriesByOrderId(orderId: string): Promise<Delivery[]> {
    this.logger.info('Getting deliveries by order ID', { orderId });
    return await this.deliveryRepo.findByOrderId(orderId);
  }

  async getDeliveryById(id: string): Promise<Delivery> {
    const delivery = await this.deliveryRepo.findById(id);
    if (!delivery) {
      throw new NotFoundException(`Delivery with ID ${id} not found`);
    }
    return delivery;
  }

  async getDeliveryByPackageId(packageId: string): Promise<Delivery> {
    const delivery = await this.deliveryRepo.findByPackageId(packageId);
    if (!delivery) {
      throw new NotFoundException(`Delivery for package ${packageId} not found`);
    }
    return delivery;
  }

  // Deprecated: Use step-based queries instead
  // async getDeliveriesByTransporterId(transporterId: string): Promise<Delivery[]> {
  //   return await this.deliveryRepo.findByTransporterId(transporterId);
  // }

  // Deprecated: Use step-based transport assignment instead
  // Transporters are now managed through delivery steps, not direct assignment
  // async assignTransporter(deliveryId: string, transporterId: string): Promise<Delivery> {
  //   // Use StepManagementService to create TRANSPORTER steps instead
  //   throw new BadRequestException('Use step-based transport assignment through delivery steps');
  // }

  async updateDeliveryStatus(deliveryId: string, status: any): Promise<Delivery> {
    const updatedDelivery = await this.deliveryRepo.updateStatus(deliveryId, status);
    if (!updatedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    this.logger.info('Delivery status updated', {
      deliveryId,
      newStatus: status
    });

    return updatedDelivery;
  }

  async startDelivery(deliveryId: string): Promise<Delivery> {
    const delivery = await this.getDeliveryById(deliveryId);

    if (delivery.status !== 'pending') {
      throw new BadRequestException(`Cannot start delivery with status ${delivery.status}`);
    }

    const updatedDelivery = await this.deliveryRepo.updateStatus(deliveryId, 'in_progress');
    if (!updatedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    // Update package status to in_transit
    await this.packageRepo.updateStatus(delivery.packageId, 'IN_TRANSIT');

    this.logger.info('Delivery started', { deliveryId });

    return updatedDelivery;
  }

  async completeDelivery(deliveryId: string): Promise<Delivery> {
    const delivery = await this.getDeliveryById(deliveryId);

    if (delivery.status !== 'in_progress') {
      throw new BadRequestException(`Cannot complete delivery with status ${delivery.status}`);
    }

    // Complete the delivery
    const completedDelivery = await this.deliveryRepo.completeDelivery(deliveryId);
    if (!completedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    // Update package status to delivered
    await this.packageRepo.updateStatus(delivery.packageId, 'DELIVERED');

    // Note: Transporters are now managed through delivery steps

    this.logger.info('Delivery completed', {
      deliveryId,
      packageId: delivery.packageId
    });

    return completedDelivery;
  }

  async updateEstimatedDeliveryTime(deliveryId: string, newEstimatedEnd: Date): Promise<Delivery> {
    const updatedDelivery = await this.deliveryRepo.updateEstimatedEnd(deliveryId, newEstimatedEnd);
    if (!updatedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    this.logger.info('Delivery estimated time updated', {
      deliveryId,
      newEstimatedEnd
    });

    return updatedDelivery;
  }

  async getActiveDeliveries(): Promise<Delivery[]> {
    return await this.deliveryRepo.findActiveDeliveries();
  }

  async getPendingDeliveries(): Promise<Delivery[]> {
    return await this.deliveryRepo.findPendingDeliveries();
  }

  async getAllDeliveries(
    limit: number = 10,
    offset: number = 0,
    status?: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
  ): Promise<Delivery[]> {
    this.logger.info('Getting all deliveries (admin)', { limit, offset, status });
    return await this.deliveryRepo.findAll(limit, offset, status);
  }

  async countDeliveries(status?: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'): Promise<number> {
    return await this.deliveryRepo.count(status);
  }

  async failDelivery(deliveryId: string, reason: string): Promise<Delivery> {
    const delivery = await this.getDeliveryById(deliveryId);

    // Update delivery status to failed
    const failedDelivery = await this.deliveryRepo.updateStatus(deliveryId, 'failed');
    if (!failedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    // Update package status to returned
    await this.packageRepo.updateStatus(delivery.packageId, 'RETURNED');

    // Note: Transporters are now managed through delivery steps

    this.logger.info('Delivery marked as failed', {
      deliveryId,
      reason
    });

    return failedDelivery;
  }

  private calculateEstimatedDeliveryTime(): Date {
    // Default estimation: 2 days from now
    const estimatedDate = new Date();
    estimatedDate.setDate(estimatedDate.getDate() + 2);
    return estimatedDate;
  }

  private calculateEstimatedDeliveryTimeWithTransporter(transporterType: string): Date {
    const estimatedDate = new Date();

    // Adjust estimation based on transporter type
    switch (transporterType) {
      case 'MOTO':
        estimatedDate.setHours(estimatedDate.getHours() + 4); // 4 hours
        break;
      case 'TAXI':
        estimatedDate.setHours(estimatedDate.getHours() + 6); // 6 hours
        break;
      case 'AGENCEDEVOYAGES':
        estimatedDate.setDate(estimatedDate.getDate() + 1); // 1 day
        break;
      default:
        estimatedDate.setDate(estimatedDate.getDate() + 2); // 2 days default
    }

    return estimatedDate;
  }

  async findByPackageId(packageId: string): Promise<Delivery | null> {
    return await this.deliveryRepo.findByPackageId(packageId);
  }

  async findById(id: string): Promise<Delivery | null> {
    return await this.deliveryRepo.findById(id);
  }

  /**
   * Get delivery steps where transporter is involved (handler or recipient)
   * For /my-deliveries page (Transporter role)
   */
  async getStepsByTransporterIds(
    transporterIds: string[],
    statusFilter?: 'current' | 'history' | 'all'
  ): Promise<any[]> {
    this.logger.info('Getting steps for transporters', { transporterIds, statusFilter });

    if (transporterIds.length === 0) {
      return [];
    }

    return await this.deliveryRepo.findStepsByTransporterIds(transporterIds, statusFilter);
  }
}