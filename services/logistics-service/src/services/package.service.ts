import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { DeliveryRepositoryService } from '../repositories/delivery.repository';
import { QRCodeService } from './qrcode.service';
import { StepManagementService } from './step-management.service';
import { DeliveryService } from './delivery.service';
import { RelayPointService } from './relay-point.service';
import { NewPackage, Package, NewDelivery } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { CreatePackageDto, InitiateDeliveryDto } from '../dto/package.dto';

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
    private readonly deliveryService: DeliveryService,
    private readonly relayPointService: RelayPointService,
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
    const createdSteps = await this.createMandatorySteps(delivery.id, dto);
    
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

    // Retourner le package avec les steps créés pour éviter les race conditions
    return { ...updatedPackage!, _createdSteps: createdSteps } as any
  }

  /**
   * Créer les étapes minimales obligatoires avec Pure LinkedList
   */
  private async createMandatorySteps(deliveryId: string, dto: CreatePackageFromPaymentDto): Promise<any[]> {
    this.logger.info('Creating mandatory delivery steps', { deliveryId });

    // Selon la nouvelle architecture: créer UNIQUEMENT l'étape finale (RELAY_POINT → BUYER)
    // L'étape initiale (SELLER → RELAY_POINT) ne sera créée que lors de l'initiation de livraison par le vendeur
    
    // Étape finale: RELAY_POINT → BUYER (récupération finale)
    const finalStep = await this.stepManagementService.createStep(deliveryId, {
      handlerType: 'RELAY_POINT',
      handlerId: dto.finalRelayPointId || 'default-relay-point',
      recipientType: 'BUYER', 
      recipientId: dto.buyerId,
      isMandatory: true,
      description: 'Récupération finale par l\'acheteur',
      relayPointId: dto.finalRelayPointId
    });

    this.logger.info('Final mandatory step created successfully', { 
      deliveryId,
      finalStepId: finalStep.id 
    });

    return [finalStep];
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

  // Méthode publique pour le controller POST /packages
  // TODO: Cette méthode simule exactement ce qui se passe lors de payment.completed
  // Une fois les communications service-à-service implémentées, elle pourra être simplifiée
  async createPackageFromDto(dto: CreatePackageDto): Promise<Package> {
    this.logger.info('Creating package manually via API (simulating payment.completed workflow)', { 
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      finalRelayPointId: dto.finalRelayPointId 
    });

    // Utiliser la même logique que payment.completed pour cohérence
    return this.createPackageFromPayment({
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
    
    // Créer étapes minimales obligatoires LinkedList
    const createdSteps = await this.createMandatorySteps(delivery.id, dto);
    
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

    // Retourner le package avec les steps créés pour éviter les race conditions
    return { ...updatedPackage!, _createdSteps: createdSteps } as any
  }

  async getPackagesByOrderId(orderId: string): Promise<Package[]> {
    const pkg = await this.packageRepo.findByOrderId(orderId);
    return pkg ? [pkg] : [];
  }

  async initiateDelivery(packageId: string, dto: any, sellerId: string): Promise<any> {
    this.logger.info('Initiating delivery for package', { packageId, sellerId, initialRelayPointId: dto.initialRelayPointId });

    // 1. Vérifier que le package existe et que l'utilisateur est le vendeur
    const packageData = await this.packageRepo.findById(packageId);
    if (!packageData) {
      throw new NotFoundException(`Package with ID ${packageId} not found`);
    }

    if (packageData.sellerId !== sellerId) {
      throw new ForbiddenException('Only the seller can initiate delivery for this package');
    }

    // 2. Vérifier que la livraison n'a pas déjà été initiée
    this.logger.info('Package data check', { 
      packageId: packageData.id, 
      currentInitialRelayPointId: packageData.initialRelayPointId,
      newInitialRelayPointId: dto.initialRelayPointId
    });
    
    if (packageData.initialRelayPointId) {
      this.logger.error(
        'Delivery already initiated',
        new Error('Delivery already initiated for this package'),
        { packageId, existingRelayPointId: packageData.initialRelayPointId }
      );
      throw new BadRequestException('Delivery already initiated for this package');
    }

    // 3. Vérifier que le point relais initial existe
    const relayPoint = await this.relayPointService.findById(dto.initialRelayPointId);
    if (!relayPoint) {
      throw new NotFoundException(`Relay point with ID ${dto.initialRelayPointId} not found`);
    }

    // 4. Mettre à jour le package avec le point relais initial
    await this.packageRepo.update(packageId, {
      initialRelayPointId: dto.initialRelayPointId
    });

    // 5. Récupérer la delivery existante
    const delivery = await this.deliveryService.findByPackageId(packageId);
    if (!delivery) {
      throw new NotFoundException(`Delivery not found for package ${packageId}`);
    }

    // 6. Créer l'étape initiale SELLER → RELAY_POINT au début de la chaîne
    const initialStep = await this.stepManagementService.createInitialStep(delivery.id, {
      handlerType: 'SELLER',
      handlerId: sellerId, // User ID du vendeur
      recipientType: 'RELAY_POINT',
      recipientId: dto.initialRelayPointId, // ID du relay point
      isMandatory: true,
      description: 'Dépôt initial par le vendeur',
      relayPointId: dto.initialRelayPointId
    });

    // 6.5. Activer l'étape initiale pour qu'elle soit scannable
    await this.stepManagementService.advanceToNextStep(delivery.id);
    this.logger.info('Initial delivery step activated', { 
      deliveryId: delivery.id, 
      initialStepId: initialStep.id 
    });

    // 7. Publier événement Kafka
    try {
      await this.kafkaProducer.emit(KAFKA_EVENTS.DELIVERY_INITIATED, {
        packageId,
        deliveryId: delivery.id,
        initialRelayPointId: dto.initialRelayPointId,
        sellerId,
        timestamp: new Date(),
        initialStepId: initialStep.id
      });
    } catch (kafkaError) {
      this.logger.error('Failed to publish delivery initiated event',
        kafkaError instanceof Error ? kafkaError : new Error(String(kafkaError)),
        { packageId, deliveryId: delivery.id }
      );
    }

    this.logger.info('Delivery initiated successfully', {
      packageId,
      deliveryId: delivery.id,
      initialStepId: initialStep.id,
      sellerId
    });

    // 8. Récupérer le package mis à jour pour obtenir l'URL du QR code
    const updatedPackage = await this.packageRepo.findById(packageId);
    const qrCodeUrl = updatedPackage?.qrCodePath ? `/packages/${updatedPackage.code}/qrcode` : null;

    return {
      success: true,
      packageId,
      deliveryId: delivery.id,
      initialStep: {
        id: initialStep.id,
        description: initialStep.description,
        status: initialStep.status
      },
      qrCodeUrl,
      trackingCode: updatedPackage?.code,
      message: 'Livraison initiée. Déposez le package au point relais.'
    };
  }

  private generateTrackingCode(): string {
    // Generate unique tracking code format: LBP-YYYYMMDD-XXXXXX
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `LBP-${dateStr}-${random}`;
  }

}