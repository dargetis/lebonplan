import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DeliveryRepositoryService } from '../repositories/delivery.repository';
import { PackageRepositoryService } from '../repositories/package.repository';
import { TransporterRepositoryService } from '../repositories/transporter.repository';
import { NewDelivery, Delivery } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';

@Injectable()
export class DeliveryService {
  constructor(
    private readonly deliveryRepo: DeliveryRepositoryService,
    private readonly packageRepo: PackageRepositoryService,
    private readonly transporterRepo: TransporterRepositoryService,
    private readonly logger: LoggerService
  ) {}

  async createDelivery(packageId: string, transporterId?: string): Promise<Delivery> {
    this.logger.info('Creating delivery', { packageId, transporterId });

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
      transporterId,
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

  async getDeliveriesByTransporterId(transporterId: string): Promise<Delivery[]> {
    return await this.deliveryRepo.findByTransporterId(transporterId);
  }

  async assignTransporter(deliveryId: string, transporterId: string): Promise<Delivery> {
    // Verify transporter is available
    const transporter = await this.transporterRepo.findById(transporterId);
    if (!transporter) {
      throw new NotFoundException(`Transporter with ID ${transporterId} not found`);
    }

    if (transporter.status !== 'LIBRE' || !transporter.isAvailable) {
      throw new BadRequestException('Transporter is not available');
    }

    // Start the delivery
    const updatedDelivery = await this.deliveryRepo.startDelivery(deliveryId, transporterId);
    if (!updatedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    // Update transporter status
    await this.transporterRepo.assignToDelivery(transporterId);

    // Recalculate estimated delivery time based on transporter
    const newEstimatedEnd = this.calculateEstimatedDeliveryTimeWithTransporter(transporter.type);
    await this.deliveryRepo.updateEstimatedEnd(deliveryId, newEstimatedEnd);

    this.logger.info('Transporter assigned to delivery', { 
      deliveryId, 
      transporterId 
    });

    return updatedDelivery;
  }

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
    
    if (!delivery.transporterId) {
      throw new BadRequestException('Cannot start delivery without assigned transporter');
    }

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

    // Free up the transporter
    if (delivery.transporterId) {
      await this.transporterRepo.completeDelivery(delivery.transporterId);
    }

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

  async failDelivery(deliveryId: string, reason: string): Promise<Delivery> {
    const delivery = await this.getDeliveryById(deliveryId);

    // Update delivery status to failed
    const failedDelivery = await this.deliveryRepo.updateStatus(deliveryId, 'failed');
    if (!failedDelivery) {
      throw new NotFoundException(`Delivery with ID ${deliveryId} not found`);
    }

    // Update package status to returned
    await this.packageRepo.updateStatus(delivery.packageId, 'RETURNED');

    // Free up the transporter
    if (delivery.transporterId) {
      await this.transporterRepo.completeDelivery(delivery.transporterId);
    }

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
}