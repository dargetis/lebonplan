import { Injectable, NotFoundException } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { DeliveryRepositoryService } from '../repositories/delivery.repository';
import { QRCodeService } from './qrcode.service';
import { StepManagementService } from './step-management.service';
import { NewPackage, Package, NewDelivery } from '../database/schema';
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
    private readonly deliveryRepo: DeliveryRepositoryService,
    private readonly qrCodeService: QRCodeService,
    private readonly stepManagementService: StepManagementService,
    private readonly logger: LoggerService,
    private readonly kafkaProducer: KafkaProducerService
  ) {}

  /**
   * Crée un package depuis un événement payment.confirmed
   * Crée automatiquement delivery + étapes minimales obligatoires avec Pure LinkedList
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
    
    // Créer delivery
    const deliveryData: NewDelivery = {
      packageId: newPackage.id,
      status: 'pending'
    };
    
    const delivery = await this.deliveryRepo.create(deliveryData);
    
    // Créer étapes minimales obligatoires LinkedList
    await this.createMandatorySteps(delivery.id, dto);
    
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
        deliveryId: delivery.id,
        timestamp: new Date()
      });
      
      this.logger.info('Package + delivery + steps created successfully', { 
        packageId: newPackage.id, 
        deliveryId: delivery.id,
        trackingCode: newPackage.code 
      });
    } catch (error) {
      this.logger.error('Failed to publish package generated event', 
        error instanceof Error ? error : new Error(String(error)), 
        { packageId: newPackage.id }
      );
      // Ne pas faire échouer l'opération principale
    }

    return updatedPackage!
  }

  /**
   * Créer les étapes minimales obligatoires avec Pure LinkedList
   */
  private async createMandatorySteps(deliveryId: string, dto: CreatePackageFromPaymentDto): Promise<void> {
    this.logger.info('Creating mandatory delivery steps', { deliveryId });

    // Étape 1: SELLER → RELAY_POINT (dépôt initial)
    const step1 = await this.stepManagementService.createStep(deliveryId, {
      handlerType: 'SELLER',
      handlerId: dto.sellerId,
      recipientType: 'RELAY_POINT',
      recipientId: dto.finalRelayPointId || 'default-relay-point', // TODO: Gérer relay point par défaut
      isMandatory: true,
      description: 'Dépôt initial par le vendeur',
      relayPointId: dto.finalRelayPointId
    });

    // Étape 2: RELAY_POINT → BUYER (récupération finale)
    await this.stepManagementService.createStep(deliveryId, {
      handlerType: 'RELAY_POINT',
      handlerId: dto.finalRelayPointId || 'default-relay-point',
      recipientType: 'BUYER', 
      recipientId: dto.buyerId,
      isMandatory: true,
      description: 'Récupération finale par l\'acheteur',
      relayPointId: dto.finalRelayPointId
    });

    this.logger.info('Mandatory steps created successfully', { 
      deliveryId,
      firstStepId: step1.id 
    });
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

  // updatePackageStatus supprimé - utiliser QR scan workflow pour gérer les statuts via LinkedList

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
    
    // Créer automatiquement la delivery associée (règle métier)
    const deliveryData: NewDelivery = {
      packageId: newPackage.id,
      status: 'pending'
    };
    const delivery = await this.deliveryRepo.create(deliveryData);
    
    // Génération automatique du QR code sécurisé
    await this.qrCodeService.generateAndSaveQRCode(newPackage.id);
    
    // Récupérer le package mis à jour avec le QR code path
    const updatedPackage = await this.packageRepo.findById(newPackage.id);
    
    this.logger.info('Package + delivery created successfully', { 
      packageId: newPackage.id, 
      deliveryId: delivery.id,
      trackingCode: newPackage.code 
    });
    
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