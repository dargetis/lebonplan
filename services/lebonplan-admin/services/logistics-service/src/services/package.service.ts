import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { RelayPointRepositoryService } from '../repositories/relay-point.repository';
import { TransporterRepositoryService } from '../repositories/transporter.repository';
import { NewPackage, Package } from '../database/schema';
import { v4 as uuidv4 } from 'uuid';
import { LoggerService } from '@lebonplan/shared-logging';

interface CreatePackageFromOrderDto {
  orderId: string;
  sellerId: string;
  buyerId: string;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  weight: string;
  height: string;
  width: string;
  description?: string;
  specialInstructions?: string;
}

@Injectable()
export class PackageService {
  constructor(
    private readonly packageRepo: PackageRepositoryService,
    private readonly relayPointRepo: RelayPointRepositoryService,
    private readonly transporterRepo: TransporterRepositoryService,
    private readonly logger: LoggerService
  ) {}

  async createPackageFromOrder(dto: CreatePackageFromOrderDto): Promise<Package> {
    this.logger.info('Creating package from order', { orderId: dto.orderId });

    // Generate unique identifiers
    const code = this.generatePackageCode();
    const trackingCode = this.generateTrackingCode();

    const packageData: NewPackage = {
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      buyerId: dto.buyerId,
      code,
      trackingCode,
      senderName: dto.senderName,
      senderPhone: dto.senderPhone,
      recipientName: dto.recipientName,
      recipientPhone: dto.recipientPhone,
      weight: dto.weight,
      height: dto.height,
      width: dto.width,
      description: dto.description,
      specialInstructions: dto.specialInstructions,
      status: 'created'
    };

    const newPackage = await this.packageRepo.create(packageData);
    
    // Automatically assign relay points based on location (if available)
    await this.autoAssignRelayPoints(newPackage.id, dto.buyerId, dto.sellerId);

    this.logger.info('Package created successfully', { 
      packageId: newPackage.id, 
      code: newPackage.code 
    });

    return newPackage;
  }

  async getPackageById(id: string): Promise<Package> {
    const pkg = await this.packageRepo.findById(id);
    if (!pkg) {
      throw new NotFoundException(`Package with ID ${id} not found`);
    }
    return pkg;
  }

  async getPackageByCode(code: string): Promise<Package> {
    const pkg = await this.packageRepo.findByCode(code);
    if (!pkg) {
      throw new NotFoundException(`Package with code ${code} not found`);
    }
    return pkg;
  }

  async getPackageByTrackingCode(trackingCode: string): Promise<Package> {
    const pkg = await this.packageRepo.findByTrackingCode(trackingCode);
    if (!pkg) {
      throw new NotFoundException(`Package with tracking code ${trackingCode} not found`);
    }
    return pkg;
  }

  async getPackagesBySellerId(sellerId: string): Promise<Package[]> {
    return await this.packageRepo.findBySellerId(sellerId);
  }

  async getPackagesByBuyerId(buyerId: string): Promise<Package[]> {
    return await this.packageRepo.findByBuyerId(buyerId);
  }

  async updatePackageStatus(id: string, status: any): Promise<Package> {
    const updatedPackage = await this.packageRepo.updateStatus(id, status);
    if (!updatedPackage) {
      throw new NotFoundException(`Package with ID ${id} not found`);
    }

    this.logger.info('Package status updated', { 
      packageId: id, 
      newStatus: status 
    });

    return updatedPackage;
  }

  async assignTransporter(packageId: string, transporterId: string): Promise<Package> {
    // Verify transporter is available
    const transporter = await this.transporterRepo.findById(transporterId);
    if (!transporter) {
      throw new NotFoundException(`Transporter with ID ${transporterId} not found`);
    }

    if (transporter.status !== 'LIBRE' || !transporter.isAvailable) {
      throw new BadRequestException('Transporter is not available');
    }

    // Assign transporter to package
    const updatedPackage = await this.packageRepo.assignTransporter(packageId, transporterId);
    if (!updatedPackage) {
      throw new NotFoundException(`Package with ID ${packageId} not found`);
    }

    // Update transporter status
    await this.transporterRepo.assignToDelivery(transporterId);

    // Update package status
    await this.packageRepo.updateStatus(packageId, 'picked_up');

    this.logger.info('Transporter assigned to package', { 
      packageId, 
      transporterId 
    });

    return updatedPackage;
  }

  async autoAssignOptimalTransporter(packageId: string): Promise<Package> {
    const pkg = await this.getPackageById(packageId);
    
    // Find available transporters that match capacity requirements
    const availableTransporters = await this.transporterRepo.findByCapacityRequirements(
      parseInt(pkg.weight || '0'),
      pkg.height || '0',
      pkg.width || '0'
    );

    if (availableTransporters.length === 0) {
      throw new BadRequestException('No available transporters match the package requirements');
    }

    // Select the best transporter (simple logic: first available)
    // TODO: Implement more sophisticated algorithm based on location, capacity, rating
    const selectedTransporter = availableTransporters[0];

    return await this.assignTransporter(packageId, selectedTransporter.id);
  }

  async markAsDelivered(packageId: string): Promise<Package> {
    const deliveredPackage = await this.packageRepo.setDelivered(packageId);
    if (!deliveredPackage) {
      throw new NotFoundException(`Package with ID ${packageId} not found`);
    }

    this.logger.info('Package marked as delivered', { packageId });

    return deliveredPackage;
  }

  async getPendingPackages(): Promise<Package[]> {
    return await this.packageRepo.findPendingPackages();
  }

  private generatePackageCode(): string {
    // Generate format: PKG-YYYYMMDD-XXXXXX
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `PKG-${dateStr}-${random}`;
  }

  private generateTrackingCode(): string {
    // Generate UUID-based tracking code
    return `TRK-${uuidv4().replace(/-/g, '').substring(0, 12).toUpperCase()}`;
  }

  private async autoAssignRelayPoints(packageId: string, buyerId: string, sellerId: string): Promise<void> {
    try {
      // TODO: Get user locations from user service
      // For now, assign first available relay points
      const availableRelayPoints = await this.relayPointRepo.findAvailable();
      
      if (availableRelayPoints.length >= 2) {
        await this.packageRepo.assignRelayPoints(
          packageId,
          availableRelayPoints[0].id,
          availableRelayPoints[1].id
        );
        
        this.logger.info('Relay points auto-assigned', { 
          packageId,
          fromRelayPoint: availableRelayPoints[0].id,
          toRelayPoint: availableRelayPoints[1].id
        });
      }
    } catch (error) {
      this.logger.warn('Failed to auto-assign relay points', { packageId, error });
    }
  }
}