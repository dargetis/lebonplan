import { Injectable, NotFoundException } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { QRCodeService } from './qrcode.service';
import { NewPackage, Package } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { CreatePackageDto } from '../dto/package.dto';

// DTO pour création package depuis événement payment.confirmed
interface CreatePackageFromPaymentDto {
  orderId: string;
  sellerId: string;
  buyerId: string;
  finalRelayPointId?: string;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  description?: string;
}

// Interface interne pour création package manuelle 
interface InternalCreatePackageDto {
  orderId: string;
  sellerId: string;
  buyerId: string;
  finalRelayPointId?: string;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  description?: string;
}

@Injectable()
export class PackageService {
  constructor(
    private readonly packageRepo: PackageRepositoryService,
    private readonly qrCodeService: QRCodeService,
    private readonly logger: LoggerService,
    private readonly kafkaProducer: KafkaProducerService
  ) {}

  /**
   * Crée un package depuis un événement payment.confirmed
   * @param dto Données du payment confirmé
   * @returns Package créé
   */
  async createPackageFromPayment(dto: CreatePackageFromPaymentDto): Promise<Package> {
    this.logger.info('Creating package from payment.confirmed event', { 
      orderId: dto.orderId,
      finalRelayPointId: dto.finalRelayPointId 
    });

    // Generate unique tracking code
    const code = this.generateTrackingCode();

    const packageData: NewPackage = {
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      buyerId: dto.buyerId,
      finalRelayPointId: dto.finalRelayPointId,
      code,
      weightGrams: dto.weightGrams,
      heightCm: dto.heightCm,
      widthCm: dto.widthCm,
      description: dto.description,
      status: 'CREATED'
    };

    const newPackage = await this.packageRepo.create(packageData);
    
    // Génération automatique du QR code sécurisé
    await this.qrCodeService.generateAndSaveQRCode(newPackage.id);
    
    // Récupérer le package mis à jour avec le QR code path
    const updatedPackage = await this.packageRepo.findById(newPackage.id);
    
    // Publier événement Kafka package.generated
    try {
      await this.kafkaProducer.emit(KAFKA_EVENTS.PACKAGE_GENERATED, {
        packageId: updatedPackage!.id,
        trackingCode: updatedPackage!.code,
        orderId: updatedPackage!.orderId,
        sellerId: updatedPackage!.sellerId,
        buyerId: updatedPackage!.buyerId,
        weightGrams: updatedPackage!.weightGrams,
        heightCm: updatedPackage!.heightCm,
        widthCm: updatedPackage!.widthCm,
        qrCodePath: updatedPackage!.qrCodePath,
        timestamp: new Date()
      });
      
      this.logger.info('Package generated event published', { 
        packageId: newPackage.id, 
        trackingCode: newPackage.code 
      });
    } catch (error) {
      this.logger.error('Failed to publish package generated event', 
        error instanceof Error ? error : new Error(String(error)), 
        { packageId: newPackage.id }
      );
      // Ne pas faire échouer l'opération principale
    }
    
    this.logger.info('Package created successfully with QR code', { 
      packageId: newPackage.id, 
      code: newPackage.code 
    });

    return updatedPackage!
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
    const pkg = await this.packageRepo.findByCode(trackingCode);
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

  async updatePackageStatus(id: string, status: 'CREATED' | 'DEPOSITED' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED'): Promise<Package> {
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

  async markAsDelivered(packageId: string): Promise<Package> {
    const deliveredPackage = await this.packageRepo.updateStatus(packageId, 'DELIVERED');
    if (!deliveredPackage) {
      throw new NotFoundException(`Package with ID ${packageId} not found`);
    }

    this.logger.info('Package marked as delivered', { packageId });

    return deliveredPackage;
  }

  async getPendingPackages(): Promise<Package[]> {
    return await this.packageRepo.findByStatus('CREATED');
  }

  // Méthode publique pour le controller
  async createPackageFromDto(dto: CreatePackageDto): Promise<Package> {
    return this.createPackage({
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      buyerId: dto.buyerId,
      finalRelayPointId: dto.finalRelayPointId,
      weightGrams: dto.weightGrams,
      heightCm: dto.heightCm,
      widthCm: dto.widthCm,
      description: dto.description
    });
  }

  // Méthode interne
  private async createPackage(dto: InternalCreatePackageDto): Promise<Package> {
    this.logger.info('Creating package manually', { 
      orderId: dto.orderId,
      finalRelayPointId: dto.finalRelayPointId 
    });

    // Generate unique tracking code
    const code = this.generateTrackingCode();

    const packageData: NewPackage = {
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      buyerId: dto.buyerId,
      finalRelayPointId: dto.finalRelayPointId,
      code,
      weightGrams: dto.weightGrams,
      heightCm: dto.heightCm,
      widthCm: dto.widthCm,
      description: dto.description,
      status: 'CREATED'
    };

    const newPackage = await this.packageRepo.create(packageData);
    
    // Génération automatique du QR code sécurisé
    await this.qrCodeService.generateAndSaveQRCode(newPackage.id);
    
    // Récupérer le package mis à jour avec le QR code path
    const updatedPackage = await this.packageRepo.findById(newPackage.id);
    
    // Publier événement Kafka package.generated
    try {
      await this.kafkaProducer.emit(KAFKA_EVENTS.PACKAGE_GENERATED, {
        packageId: updatedPackage!.id,
        trackingCode: updatedPackage!.code,
        orderId: updatedPackage!.orderId,
        sellerId: updatedPackage!.sellerId,
        buyerId: updatedPackage!.buyerId,
        weightGrams: updatedPackage!.weightGrams,
        heightCm: updatedPackage!.heightCm,
        widthCm: updatedPackage!.widthCm,
        qrCodePath: updatedPackage!.qrCodePath,
        timestamp: new Date()
      });
      
      this.logger.info('Package generated event published', { 
        packageId: newPackage.id, 
        trackingCode: newPackage.code 
      });
    } catch (error) {
      this.logger.error('Failed to publish package generated event', 
        error instanceof Error ? error : new Error(String(error)), 
        { packageId: newPackage.id }
      );
      // Ne pas faire échouer l'opération principale
    }
    
    this.logger.info('Package created successfully with QR code', { 
      packageId: newPackage.id, 
      code: newPackage.code 
    });

    return updatedPackage!
  }

  async getPackagesByOrderId(orderId: string): Promise<Package[]> {
    const pkg = await this.packageRepo.findByOrderId(orderId);
    return pkg ? [pkg] : [];
  }

  private generateTrackingCode(): string {
    // Generate unique tracking code format: LBP-YYYYMMDD-XXXXXX
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `LBP-${dateStr}-${random}`;
  }

}