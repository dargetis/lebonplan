import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PackageRepository } from '../repositories/package.repository';
import { DeliveryRepository } from '../repositories/delivery.repository';
import { AgencyRepository } from '../repositories/agency.repository';
import { QRCodeService } from './qrcode.service';
import { StepManagementService } from './step-management.service';
import { DeliveryService } from './delivery.service';
import { RelayPointService } from './relay-point.service';
import { DeliveryRoute, DeliveryStep as RouteStep } from './delivery-pricing.service';
import { DeliveryStatus } from './delivery-status.resolver';
import { DistanceService } from './distance.service';
import { CalculatedRoutesRepository } from '../repositories/calculated-routes.repository';
import { NewPackage, Package, NewDelivery } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { CreatePackageDto, ChangeInitialRelayPointDto } from '../dto/package.dto';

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

interface SelectedRoute {
  sellerId: string;
  routeId: string;
}

interface InitialRelayPointChangeResult {
  steps: RouteStep[];
  sellerPriceFcfa: number;
  originalInitialRelayPointId: string;
}

function toErrorMeta(error: unknown) {
  if (error instanceof Error) {
    return {
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack?.split('\n').slice(0, 6).join('\n'),
    };
  }

  return {
    errorName: typeof error,
    errorMessage: String(error),
  };
}

@Injectable()
export class PackageService {
  constructor(
    private readonly packageRepo: PackageRepository,
    private readonly deliveryRepo: DeliveryRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly qrCodeService: QRCodeService,
    private readonly stepManagementService: StepManagementService,
    private readonly deliveryService: DeliveryService,
    private readonly relayPointService: RelayPointService,
    private readonly distanceService: DistanceService,
    private readonly calculatedRoutesRepository: CalculatedRoutesRepository,
    private readonly logger: LoggerService,
    private readonly kafkaProducer: KafkaProducerService
  ) { }

  /**
   * Crée un package depuis un événement payment.confirmed
   * Crée automatiquement delivery + étapes minimales obligatoires avec Pure LinkedList
   * @param dto Données du payment confirmé
   * @returns Package créé
   */
  /**
   * Get packages at a relay point
   * For /my-relay-point page (Relay Point Representative role)
   * @param relayPointId Relay point ID
   * @param statusFilter 'current' (pending/active), 'history' (completed/failed/skipped), or 'all'
   */
  async getPackagesAtRelayPoint(
    relayPointId: string,
    statusFilter?: 'current' | 'history' | 'all'
  ): Promise<any[]> {
    this.logger.info('Getting packages at relay point', { relayPointId, statusFilter });

    return await this.packageRepo.findPackagesAtRelayPoint(relayPointId, statusFilter || 'current');
  }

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
    };

    const delivery = await this.deliveryRepo.create(deliveryData);

    // Créer étapes minimales obligatoires LinkedList
    const createdSteps = await this.createMandatorySteps(delivery.id, dto);

    // Génération automatique du QR code sécurisé
    await this.qrCodeService.generateAndSaveQRCode(newPackage.id);

    // Récupérer le package mis à jour avec le QR code path
    const updatedPackage = await this.packageRepo.findById(newPackage.id);

    // Publier événement Kafka package.generated (pour notifier l'escrow service)
    try {
      await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].PACKAGE_GENERATED, {
        packageId: updatedPackage!.id,
        trackingCode: updatedPackage!.code,
        orderId: updatedPackage!.orderId,
        sellerId: updatedPackage!.sellerId,
        buyerId: updatedPackage!.buyerId,
        weightGrams: updatedPackage!.weightGrams,
        heightCm: updatedPackage!.heightCm,
        widthCm: updatedPackage!.widthCm,
        qrCodePath: updatedPackage!.qrCodePath,
        deliveryId: delivery.id, // Ajouté pour l'escrow service
        timestamp: new Date()
      });

      this.logger.info('Package generated event published', {
        packageId: updatedPackage!.id,
        orderId: updatedPackage!.orderId,
        sellerId: updatedPackage!.sellerId
      });
    } catch (error) {
      this.logger.error('Failed to publish package generated event',
        error instanceof Error ? error : new Error(String(error)),
        { packageId: updatedPackage!.id }
      );
      // Ne pas faire échouer l'opération principale
    }

    this.logger.info('Package + delivery + steps created successfully', {
      packageId: newPackage.id,
      deliveryId: delivery.id,
      trackingCode: newPackage.code
    });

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


    this.logger.info('Package created successfully with QR code', {
      packageId: newPackage.id,
      code: newPackage.code
    });

    // Retourner le package avec les steps créés pour éviter les race conditions
    return { ...updatedPackage!, _createdSteps: createdSteps } as any
  }

  async getPackagesByOrderId(orderId: string): Promise<Package[]> {
    return await this.packageRepo.findByOrderId(orderId);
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

    if (!packageData.initialRelayPointId) {
      throw new BadRequestException('Initial relay point must be confirmed before initiating delivery');
    }

    if (dto.initialRelayPointId !== packageData.initialRelayPointId) {
      throw new BadRequestException('Initial relay point does not match the confirmed seller choice');
    }

    // 2. Récupérer la delivery existante
    const delivery = await this.deliveryService.findByPackageId(packageId);
    if (!delivery) {
      throw new NotFoundException(`Delivery not found for package ${packageId}`);
    }

    const currentStep = await this.stepManagementService.findCurrentStep(delivery.id);
    if (currentStep || delivery.status !== DeliveryStatus.PENDING) {
      throw new BadRequestException('Delivery already initiated for this package');
    }

    let initialStep;
    try {
      initialStep = await this.stepManagementService.advanceToNextStep(delivery.id);
    } catch (error) {
      const orderedSteps = await this.stepManagementService.getStepsInOrder(delivery.id).catch(() => []);
      this.logger.error(
        'Failed while advancing initial delivery step',
        error instanceof Error ? error : new Error(String(error)),
        {
          packageId,
          deliveryId: delivery.id,
          packageStatus: packageData.status,
          deliveryStatus: delivery.status,
          currentStepId: currentStep?.id ?? null,
          stepsCount: orderedSteps.length,
          steps: orderedSteps.map((step) => ({
            id: step.id,
            status: step.status,
            handlerType: step.handlerType,
            handlerId: step.handlerId,
            recipientType: step.recipientType,
            recipientId: step.recipientId,
            relayPointId: step.relayPointId,
            previousStepId: step.previousStepId,
            nextStepId: step.nextStepId,
          })),
          ...toErrorMeta(error),
        },
      );
      throw error;
    }

    if (!initialStep) {
      throw new BadRequestException('No confirmed delivery steps found for this package');
    }

    this.logger.info('Initial delivery step activated', {
      deliveryId: delivery.id,
      initialStepId: initialStep.id
    });

    // 12. Publier événement Kafka
    try {
      await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].DELIVERY_INITIATED, {
        packageId,
        deliveryId: delivery.id,
        initialRelayPointId: packageData.initialRelayPointId,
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

    // 13. Récupérer le package mis à jour pour obtenir l'URL du QR code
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

  async changeInitialRelayPoint(
    packageId: string,
    dto: ChangeInitialRelayPointDto,
    sellerId: string,
  ): Promise<any> {
    const packageData = await this.packageRepo.findById(packageId);
    if (!packageData) {
      throw new NotFoundException(`Package with ID ${packageId} not found`);
    }

    if (packageData.sellerId !== sellerId) {
      throw new ForbiddenException('Only the seller can update the initial relay point for this package');
    }

    const delivery = await this.deliveryService.findByPackageId(packageId);
    if (!delivery) {
      throw new NotFoundException(`Delivery not found for package ${packageId}`);
    }

    const currentStep = await this.stepManagementService.findCurrentStep(delivery.id);
    if (currentStep || delivery.status !== DeliveryStatus.PENDING) {
      throw new BadRequestException('Initial relay point can no longer be changed after delivery start');
    }

    const calculatedRoutes = await this.calculatedRoutesRepository.findByOrderId(packageData.orderId);
    if (!calculatedRoutes) {
      throw new NotFoundException(`Calculated routes not found for order ${packageData.orderId}`);
    }

    const originalRoute = this.resolveSelectedRouteForSeller(calculatedRoutes, sellerId) as DeliveryRoute | null;
    if (!originalRoute) {
      throw new NotFoundException(`Selected route not found for seller ${sellerId}`);
    }

    const preview = await this.previewInitialRelayPointChange(packageData, originalRoute, dto.newInitialRelayPointId);
    const currentState = await this.getCurrentInitialRelayPointState(packageData, delivery.id, originalRoute);
    const additionalSellerCostFcfa = preview.sellerPriceFcfa - currentState.sellerPriceFcfa;

    if (dto.mode === 'confirm') {
      await this.stepManagementService.replaceSteps(
        delivery.id,
        preview.steps.map((step) => this.mapRouteStepToCreateStepData(step, packageData)),
      );

      await this.packageRepo.update(packageId, {
        initialRelayPointId: dto.newInitialRelayPointId,
      });
    }

    return {
      success: true,
      mode: dto.mode,
      packageId,
      deliveryId: delivery.id,
      originalInitialRelayPointId: currentState.initialRelayPointId,
      selectedInitialRelayPointId: dto.newInitialRelayPointId,
      previousSellerPriceFcfa: currentState.sellerPriceFcfa,
      sellerPriceFcfa: preview.sellerPriceFcfa,
      additionalSellerCostFcfa,
      steps: preview.steps.map((step) => this.mapRouteStepToResponseStep(step, packageData)),
      message: additionalSellerCostFcfa > 0
        ? 'Le changement ajoute un transfert intra-ville payé par le vendeur.'
        : additionalSellerCostFcfa < 0
          ? 'Le changement réduit le coût vendeur confirmé.'
          : 'Le changement ne modifie pas le coût vendeur.'
    };
  }

  private generateTrackingCode(): string {
    // Generate unique tracking code format: LBP-YYYYMMDD-XXXXXX
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `LBP-${dateStr}-${random}`;
  }

  private resolveSelectedRouteForSeller(calculatedRoutes: any, sellerId: string): any | null {
    const routes = Array.isArray(calculatedRoutes.routes) ? calculatedRoutes.routes : [];
    const selections = Array.isArray(calculatedRoutes.selectedRoutes)
      ? (calculatedRoutes.selectedRoutes as SelectedRoute[])
      : [];

    const selectedRouteId = selections.find((selection) => selection.sellerId === sellerId)?.routeId;
    if (selectedRouteId) {
      return routes.find((route: any) => route.sellerId === sellerId && route.routeId === selectedRouteId) || null;
    }

    const sellerRoutes = routes.filter((route: any) => route.sellerId === sellerId);
    if (sellerRoutes.length === 1) {
      return sellerRoutes[0];
    }

    return null;
  }

  private async previewInitialRelayPointChange(
    packageData: Package,
    originalRoute: DeliveryRoute,
    newInitialRelayPointId: string,
  ): Promise<InitialRelayPointChangeResult> {
    const originalInitialRelayPointId = originalRoute.steps[0]?.relayPoint?.id;
    if (!originalInitialRelayPointId) {
      throw new BadRequestException('Selected route has no initial relay point');
    }

    const originalInitialRelayPoint = await this.relayPointService.findById(originalInitialRelayPointId);
    const newInitialRelayPoint = await this.relayPointService.findById(newInitialRelayPointId);
    if (!originalInitialRelayPoint || !newInitialRelayPoint) {
      throw new NotFoundException('Initial relay point not found');
    }

    if (originalInitialRelayPoint.city.trim().toLowerCase() !== newInitialRelayPoint.city.trim().toLowerCase()) {
      throw new BadRequestException('Initial relay point change must remain in the same city');
    }

    if (newInitialRelayPointId === originalInitialRelayPointId) {
      return {
        steps: this.renumberRouteSteps(
          originalRoute.steps.map((step, index) => index === 0
            ? {
              ...step,
              relayPoint: {
                id: newInitialRelayPoint.id,
                name: newInitialRelayPoint.name,
                address: newInitialRelayPoint.address,
                city: newInitialRelayPoint.city,
              },
            }
            : step),
        ),
        sellerPriceFcfa: originalRoute.sellerPriceFCFA,
        originalInitialRelayPointId,
      };
    }

    const adjustedSteps: RouteStep[] = [
      {
        ...originalRoute.steps[0],
        relayPoint: {
          id: newInitialRelayPoint.id,
          name: newInitialRelayPoint.name,
          address: newInitialRelayPoint.address,
          city: newInitialRelayPoint.city,
        },
        priceFcfa: 0,
        paidBy: 'FREE',
      },
    ];

    let additionalSellerCostFcfa = 0;
    const sameAgencySwap = await this.isSameAgencyRelaySwap(
      originalInitialRelayPointId,
      newInitialRelayPointId,
      originalInitialRelayPoint.city,
      newInitialRelayPoint.city,
    );

    if (!sameAgencySwap) {
      const connectionStep = await this.buildSellerConnectionStep(
        originalRoute,
        newInitialRelayPoint,
        originalInitialRelayPoint,
      );
      adjustedSteps.push(connectionStep);
      additionalSellerCostFcfa += connectionStep.priceFcfa;
    }

    adjustedSteps.push(...originalRoute.steps.slice(1));

    return {
      steps: this.renumberRouteSteps(adjustedSteps),
      sellerPriceFcfa: originalRoute.sellerPriceFCFA + additionalSellerCostFcfa,
      originalInitialRelayPointId,
    };
  }

  private async getCurrentInitialRelayPointState(
    packageData: Package,
    deliveryId: string,
    originalRoute: DeliveryRoute,
  ): Promise<{ initialRelayPointId: string; sellerPriceFcfa: number }> {
    const fallbackInitialRelayPointId = originalRoute.steps[0]?.relayPoint?.id;
    if (!fallbackInitialRelayPointId) {
      throw new BadRequestException('Selected route has no initial relay point');
    }

    if (!packageData.initialRelayPointId) {
      return {
        initialRelayPointId: fallbackInitialRelayPointId,
        sellerPriceFcfa: originalRoute.sellerPriceFCFA,
      };
    }

    const existingSteps = await this.stepManagementService.getStepsInOrder(deliveryId);
    if (existingSteps.length === 0) {
      return {
        initialRelayPointId: packageData.initialRelayPointId,
        sellerPriceFcfa: originalRoute.sellerPriceFCFA,
      };
    }

    return {
      initialRelayPointId: existingSteps[0]?.relayPointId || packageData.initialRelayPointId,
      sellerPriceFcfa: existingSteps.reduce((sum, step) => {
        return sum + (step.paidBy === 'SELLER' ? step.priceFcfa ?? 0 : 0);
      }, 0),
    };
  }

  private async buildSellerConnectionStep(
    originalRoute: DeliveryRoute,
    newInitialRelayPoint: any,
    originalInitialRelayPoint: any,
  ): Promise<RouteStep> {
    const pricedTransferStep = originalRoute.steps.find(
      (step) => step.type === 'INTRA_CITY_TRANSFER' && typeof step.pricePerKm === 'number',
    );

    if (!pricedTransferStep?.pricePerKm) {
      throw new BadRequestException('Cannot compute seller adjustment because no transporter pricing basis is available on the selected route');
    }

    const distance = await this.distanceService.calculateDistance(
      Number(newInitialRelayPoint.latitude),
      Number(newInitialRelayPoint.longitude),
      Number(originalInitialRelayPoint.latitude),
      Number(originalInitialRelayPoint.longitude),
    );

    return {
      step: 0,
      type: 'INTRA_CITY_TRANSFER',
      description: `Transfert vers ${originalInitialRelayPoint.name}`,
      from: {
        id: newInitialRelayPoint.id,
        name: newInitialRelayPoint.name,
        city: newInitialRelayPoint.city,
      },
      to: {
        id: originalInitialRelayPoint.id,
        name: originalInitialRelayPoint.name,
        city: originalInitialRelayPoint.city,
      },
      priceFcfa: Math.round(distance.distanceKm * pricedTransferStep.pricePerKm),
      paidBy: 'SELLER',
      distanceKm: distance.distanceKm,
      distanceText: distance.distanceText,
      pricePerKm: pricedTransferStep.pricePerKm,
      pricingRefs: Array.isArray(pricedTransferStep.pricingRefs) ? pricedTransferStep.pricingRefs : [],
    };
  }

  private async isSameAgencyRelaySwap(
    originalRelayPointId: string,
    newRelayPointId: string,
    originalCity: string,
    newCity: string,
  ): Promise<boolean> {
    if (originalCity.trim().toLowerCase() !== newCity.trim().toLowerCase()) {
      return false;
    }

    const [originalAgencyId, newAgencyId] = await Promise.all([
      this.agencyRepository.findAgencyByRelayPointId(originalRelayPointId),
      this.agencyRepository.findAgencyByRelayPointId(newRelayPointId),
    ]);

    return Boolean(originalAgencyId && newAgencyId && originalAgencyId === newAgencyId);
  }

  private renumberRouteSteps(steps: RouteStep[]): RouteStep[] {
    return steps.map((step, index) => ({
      ...step,
      step: index + 1,
    }));
  }

  private mapRouteStepToCreateStepData(step: RouteStep, packageData: Package) {
    if (step.type === 'SELLER_DEPOSIT' && step.relayPoint) {
      return {
        handlerType: 'SELLER' as const,
        handlerId: packageData.sellerId,
        recipientType: 'RELAY_POINT' as const,
        recipientId: step.relayPoint.id,
        relayPointId: step.relayPoint.id,
        isMandatory: true,
        description: step.description,
        priceFcfa: step.priceFcfa,
        paidBy: step.paidBy,
        pricingRefs: (step.pricingRefs as Array<Record<string, unknown>>) ?? [],
      };
    }

    if (step.type === 'BUYER_PICKUP' && step.relayPoint) {
      return {
        handlerType: 'RELAY_POINT' as const,
        handlerId: step.relayPoint.id,
        recipientType: 'BUYER' as const,
        recipientId: packageData.buyerId,
        relayPointId: step.relayPoint.id,
        isMandatory: true,
        description: step.description,
        priceFcfa: step.priceFcfa,
        paidBy: step.paidBy,
        pricingRefs: (step.pricingRefs as Array<Record<string, unknown>>) ?? [],
      };
    }

    return {
      handlerType: 'RELAY_POINT' as const,
      handlerId: step.from?.id || packageData.initialRelayPointId || packageData.finalRelayPointId || packageData.sellerId,
      recipientType: 'RELAY_POINT' as const,
      recipientId: step.to?.id || packageData.finalRelayPointId || packageData.buyerId,
      relayPointId: step.to?.id || step.from?.id,
      isMandatory: true,
      description: step.description,
      priceFcfa: step.priceFcfa,
      paidBy: step.paidBy,
      pricingRefs: (step.pricingRefs as Array<Record<string, unknown>>) ?? [],
    };
  }

  private mapRouteStepToResponseStep(step: RouteStep, packageData: Package) {
    const mapped = this.mapRouteStepToCreateStepData(step, packageData);
    return {
      id: `${step.type}-${step.step}`,
      handlerType: mapped.handlerType,
      handlerId: mapped.handlerId,
      recipientType: mapped.recipientType,
      recipientId: mapped.recipientId,
      status: 'pending',
      description: mapped.description || '',
      relayPointId: mapped.relayPointId,
      isMandatory: mapped.isMandatory ?? true,
      priceFcfa: mapped.priceFcfa ?? 0,
      paidBy: mapped.paidBy ?? 'FREE',
      pricingRefs: mapped.pricingRefs ?? [],
    };
  }

}
