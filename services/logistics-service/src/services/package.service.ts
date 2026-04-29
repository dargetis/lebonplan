import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PackageRepository } from '../repositories/package.repository';
import { DeliveryRepository } from '../repositories/delivery.repository';
import { AgencyRepository } from '../repositories/agency.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { QRCodeService } from './qrcode.service';
import { StepManagementService } from './step-management.service';
import { DeliveryService } from './delivery.service';
import { RelayPointService } from './relay-point.service';
import { DeliveryRoute, DeliveryStep as RouteStep, PaidBy, StepType } from './delivery-pricing.service';
import { DeliveryStatus } from './delivery-status.resolver';
import { DistanceService } from './distance.service';
import { NewPackage, Package, NewDelivery, DeliveryStep, Transporter } from '../database/schema';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { CreatePackageDto, ChangeInitialRelayPointDto } from '../dto/package.dto';

// DTO pour création package depuis événement payment.confirmed
interface CreatePackageFromPaymentDto {
  orderId: string;
  sellerId: string;
  buyerId: string;
  depositCity: string; // ex: "cm:douala" — ville de dépôt du groupe
  finalRelayPointId?: string;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  description?: string;
  sellerRoute?: DeliveryRoute | null;
}

// Interface interne pour création package manuelle
interface InternalCreatePackageDto {
  orderId: string;
  sellerId: string;
  buyerId: string;
  depositCity: string;
  finalRelayPointId?: string;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  description?: string;
}

interface InitialRelayPointChangeResult {
  steps: RouteStep[];
  sellerPriceFcfa: number;
  originalInitialRelayPointId: string;
}

/**
 * Extension interne de RouteStep pour préserver les types handler/recipient réels
 * lors des conversions DB→RouteStep (round-trip dans changeInitialRelayPoint).
 */
interface InternalRouteStep extends RouteStep {
  _handlerType?: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
  _recipientType?: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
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
    private readonly transporterRepo: TransporterRepository,
    private readonly qrCodeService: QRCodeService,
    private readonly stepManagementService: StepManagementService,
    private readonly deliveryService: DeliveryService,
    private readonly relayPointService: RelayPointService,
    private readonly distanceService: DistanceService,
    private readonly logger: LoggerService,
    private readonly kafkaProducer: KafkaProducerService
  ) { }

  async getRelayPointDeliverySummaries(
    relayPointId: string,
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    this.logger.info('Getting relay point delivery summaries', { relayPointId, statusFilter });

    await this.relayPointService.getOperationalRelayPointById(relayPointId);

    return this.deliveryService.getPackageSummariesByRelayPointIds(
      [relayPointId],
      statusFilter || 'current',
    );
  }

  async createPackageFromPayment(dto: CreatePackageFromPaymentDto): Promise<Package> {
    this.logger.info('Creating package from payment.confirmed event', {
      orderId: dto.orderId,
      depositCity: dto.depositCity,
      finalRelayPointId: dto.finalRelayPointId,
      hasSellerRoute: !!dto.sellerRoute,
    });

    if (!dto.finalRelayPointId) {
      throw new BadRequestException('finalRelayPointId est requis pour créer un colis');
    }

    await this.relayPointService.getOperationalRelayPointById(dto.finalRelayPointId);

    // Generate unique tracking code
    const code = this.generateTrackingCode();

    const packageData: NewPackage = {
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      buyerId: dto.buyerId,
      depositCity: dto.depositCity,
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

    // Copier tous les steps de la route sélectionnée en BD, ou créer les steps minimaux obligatoires
    if (dto.sellerRoute && dto.sellerRoute.steps.length > 0) {
      await this.createAllStepsFromRoute(delivery.id, dto.sellerRoute, newPackage);

      // Dériver le point relais initial depuis le premier step de la route (SELLER_DEPOSIT)
      const initialRelayPointId = dto.sellerRoute.steps
        .find(s => s.type === 'SELLER_DEPOSIT')?.relayPoint?.id;
      if (initialRelayPointId) {
        await this.packageRepo.update(newPackage.id, { initialRelayPointId });
      }
    } else {
      // Fallback pour les appels sans route (ex: POST /packages manuel)
      await this.createMandatorySteps(delivery.id, dto);
    }

    // Génération automatique du QR code sécurisé
    await this.qrCodeService.generateAndSaveQRCode(newPackage.id);

    // Récupérer le package mis à jour avec le QR code path et initialRelayPointId
    const updatedPackage = await this.packageRepo.findById(newPackage.id);

    // Publier événement Kafka package.generated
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
        deliveryId: delivery.id,
        depositCity: dto.depositCity,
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

    return updatedPackage!;
  }

  /**
   * Copier tous les steps de la route calculée sélectionnée dans de vrais deliverySteps en BD.
   * Après ce point, plus aucune opération logistique n'accède aux calculatedRoutes.
   *
   * Chaque step de transfert (INTRA_CITY_TRANSFER / INTER_CITY_TRANSPORT) est splitté en
   * 2 steps DB : RELAY_POINT→TRANSPORTER (pickup) + TRANSPORTER→RELAY_POINT (depot).
   * Le transporteur est auto-assigné selon la zone.
   * Si aucun transporteur disponible, fallback 1 step RELAY_POINT→RELAY_POINT (réassignable via reassignAgencyDeliveryTransporter).
   *
   * Pour les steps INTRA_CITY_TRANSFER, pricePerKm est stocké dans pricingRefs ({ _pricePerKm })
   * afin que changeInitialRelayPoint puisse le retrouver sans accéder aux calculatedRoutes.
   */
  private async createAllStepsFromRoute(
    deliveryId: string,
    route: DeliveryRoute,
    pkg: Package,
  ): Promise<DeliveryStep[]> {
    this.logger.info('Creating all steps from selected route', {
      deliveryId,
      stepsCount: route.steps.length,
    });

    const created: DeliveryStep[] = [];
    for (const routeStep of route.steps) {
      const stepsForThisRouteStep = await this.createDbStepsForRouteStep(deliveryId, routeStep, pkg);
      created.push(...stepsForThisRouteStep);
    }

    this.logger.info('All route steps created in DB', { deliveryId, dbStepsCount: created.length });
    return created;
  }

  /**
   * Traduit un seul RouteStep en 1 ou 2 DB steps selon le type.
   * - SELLER_DEPOSIT / BUYER_PICKUP : 1 step direct
   * - INTRA_CITY_TRANSFER / INTER_CITY_TRANSPORT : 2 steps (pickup relay→transporter + depot transporter→relay)
   *   avec transporter auto-assigné. Fallback 1 step RELAY_POINT→RELAY_POINT si aucun dispo.
   */
  private async createDbStepsForRouteStep(
    deliveryId: string,
    routeStep: RouteStep,
    pkg: Package,
  ): Promise<DeliveryStep[]> {
    const DEFAULT_COUNTRY_CODE = (process.env.LOGISTICS_ROUTE_COUNTRY_CODE || 'CM').toLowerCase();
    const toCityKey = (city: string) => `${DEFAULT_COUNTRY_CODE}:${city.toLowerCase().trim()}`;

    if (routeStep.type === 'SELLER_DEPOSIT' || routeStep.type === 'BUYER_PICKUP') {
      const stepData = this.mapRouteStepToCreateStepData(routeStep, pkg);
      const step = await this.stepManagementService.createStep(deliveryId, stepData);
      return [step];
    }

    // INTRA_CITY_TRANSFER ou INTER_CITY_TRANSPORT : tenter l'auto-assignation d'un transporteur
    const fromRelayPointId = routeStep.from?.id;
    const toRelayPointId = routeStep.to?.id;

    if (!fromRelayPointId || !toRelayPointId) {
      // Fallback sans données de relay points
      const stepData = this.mapRouteStepToCreateStepData(routeStep, pkg);
      if (routeStep.type === 'INTRA_CITY_TRANSFER' && typeof routeStep.pricePerKm === 'number') {
        stepData.pricingRefs = [...(stepData.pricingRefs ?? []), { _pricePerKm: routeStep.pricePerKm }];
      }
      const step = await this.stepManagementService.createStep(deliveryId, stepData);
      return [step];
    }

    let transporter: Transporter | null = null;

    if (routeStep.type === 'INTRA_CITY_TRANSFER') {
      const cityKey = toCityKey(routeStep.from?.city ?? '');
      if (cityKey !== `${DEFAULT_COUNTRY_CODE}:`) {
        const candidates = await this.transporterRepo.findAvailableByZone(cityKey);
        if (candidates.length > 0) {
          const completedMap = await this.transporterRepo.countCompletedStepsByIds(candidates.map(t => t.id));
          transporter = TransporterRepository.selectWeighted(candidates, completedMap);
        }
      }
    } else {
      // INTER_CITY_TRANSPORT : utiliser l'agence des pricingRefs + filtre zones sur les 2 villes
      const agencyRef = (routeStep.pricingRefs ?? []).find(r => r.scopeType === 'AGENCY');
      const agencyId = agencyRef?.scopeId ?? null;
      if (agencyId) {
        const agencyTransporterIds = await this.agencyRepository.findTransportersByAgencyId(agencyId);
        const cityKey1 = toCityKey(routeStep.from?.city ?? '');
        const cityKey2 = toCityKey(routeStep.to?.city ?? '');
        const candidates = await this.transporterRepo.findAvailableByIdsAndZones(
          agencyTransporterIds,
          cityKey1,
          cityKey2,
        );
        if (candidates.length > 0) {
          const completedMap = await this.transporterRepo.countCompletedStepsByIds(candidates.map(t => t.id));
          transporter = TransporterRepository.selectWeighted(candidates, completedMap);
        }
      }
    }

    if (!transporter) {
      // Fallback : step RELAY_POINT→RELAY_POINT (réassignable via reassignAgencyDeliveryTransporter)
      this.logger.warn('No available transporter found for route step, using fallback RELAY_POINT→RELAY_POINT', {
        deliveryId,
        stepType: routeStep.type,
        fromRelayPointId,
        toRelayPointId,
      });
      const fallbackPricingRefs: Array<Record<string, unknown>> = [
        ...(routeStep.pricingRefs as Array<Record<string, unknown>> ?? []),
      ];
      if (routeStep.type === 'INTRA_CITY_TRANSFER' && typeof routeStep.pricePerKm === 'number') {
        fallbackPricingRefs.push({ _pricePerKm: routeStep.pricePerKm });
      }
      const step = await this.stepManagementService.createStep(deliveryId, {
        handlerType: 'RELAY_POINT',
        handlerId: fromRelayPointId,
        recipientType: 'RELAY_POINT',
        recipientId: toRelayPointId,
        relayPointId: fromRelayPointId,
        isMandatory: true,
        description: routeStep.description,
        priceFcfa: routeStep.priceFcfa,
        paidBy: routeStep.paidBy,
        pricingRefs: fallbackPricingRefs,
      });
      return [step];
    }

    // 2 steps : pickup (relay→transporter) + depot (transporter→relay)
    const pickupPricingRefs: Array<Record<string, unknown>> = [
      ...(routeStep.pricingRefs as Array<Record<string, unknown>> ?? []),
    ];
    if (routeStep.type === 'INTRA_CITY_TRANSFER' && typeof routeStep.pricePerKm === 'number') {
      pickupPricingRefs.push({ _pricePerKm: routeStep.pricePerKm });
    }

    const pickupStep = await this.stepManagementService.createStep(deliveryId, {
      handlerType: 'RELAY_POINT',
      handlerId: fromRelayPointId,
      recipientType: 'TRANSPORTER',
      recipientId: transporter.id,
      relayPointId: fromRelayPointId,
      isMandatory: true,
      description: `Remise au transporteur ${transporter.name}${routeStep.description ? ` — ${routeStep.description}` : ''}`,
      priceFcfa: routeStep.priceFcfa,
      paidBy: routeStep.paidBy,
      pricingRefs: pickupPricingRefs,
    });

    const depositStep = await this.stepManagementService.createStep(deliveryId, {
      handlerType: 'TRANSPORTER',
      handlerId: transporter.id,
      recipientType: 'RELAY_POINT',
      recipientId: toRelayPointId,
      relayPointId: toRelayPointId,
      isMandatory: true,
      description: `Dépôt au point relais — ${transporter.name}`,
      priceFcfa: 0,
      paidBy: 'FREE',
      pricingRefs: [],
    });

    this.logger.info('Created 2 DB steps for route transfer step', {
      deliveryId,
      stepType: routeStep.type,
      transporterId: transporter.id,
      pickupStepId: pickupStep.id,
      depositStepId: depositStep.id,
    });

    return [pickupStep, depositStep];
  }

  /**
   * Créer les étapes minimales obligatoires (fallback quand pas de route disponible).
   * Utilisé uniquement pour les créations manuelles via POST /packages.
   */
  private async createMandatorySteps(deliveryId: string, dto: CreatePackageFromPaymentDto): Promise<any[]> {
    this.logger.info('Creating mandatory delivery steps (fallback)', { deliveryId });

    const finalStep = await this.stepManagementService.createStep(deliveryId, {
      handlerType: 'RELAY_POINT',
      handlerId: dto.finalRelayPointId || 'default-relay-point',
      recipientType: 'BUYER',
      recipientId: dto.buyerId,
      isMandatory: true,
      description: 'Récupération finale par l\'acheteur',
      relayPointId: dto.finalRelayPointId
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
  async createPackageFromDto(dto: CreatePackageDto): Promise<Package> {
    this.logger.info('Creating package manually via API (simulating payment.completed workflow)', {
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      finalRelayPointId: dto.finalRelayPointId
    });

    return this.createPackageFromPayment({
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      buyerId: dto.buyerId,
      depositCity: '',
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

    const code = this.generateTrackingCode();

    const packageData: NewPackage = {
      orderId: dto.orderId,
      sellerId: dto.sellerId,
      buyerId: dto.buyerId,
      depositCity: dto.depositCity,
      finalRelayPointId: dto.finalRelayPointId,
      code,
      weightGrams: dto.weightGrams,
      heightCm: dto.heightCm,
      widthCm: dto.widthCm,
      description: dto.description,
      status: 'CREATED'
    };

    const newPackage = await this.packageRepo.create(packageData);

    const deliveryData: NewDelivery = {
      packageId: newPackage.id,
    };
    const delivery = await this.deliveryRepo.create(deliveryData);

    await this.createMandatorySteps(delivery.id, dto);

    await this.qrCodeService.generateAndSaveQRCode(newPackage.id);

    const updatedPackage = await this.packageRepo.findById(newPackage.id);

    this.logger.info('Package + delivery created successfully', {
      packageId: newPackage.id,
      deliveryId: delivery.id,
      trackingCode: newPackage.code
    });

    return updatedPackage!;
  }

  async getPackagesByOrderId(orderId: string): Promise<Package[]> {
    return await this.packageRepo.findByOrderId(orderId);
  }

  /**
   * Calcule les flags de complétion pour l'event package.delivered.
   * Appelé après que le package courant est marqué DELIVERED en DB.
   */
  async getDeliveryCompletionFlags(orderId: string, sellerId: string): Promise<{
    sellerDeliverySummary: Array<{ deliveryId: string; status: string }>;
    allSellerDeliveriesDelivered: boolean;
    allOrderDeliveriesDelivered: boolean;
  }> {
    const [sellerPackages, orderPackages] = await Promise.all([
      this.packageRepo.findByOrderAndSeller(orderId, sellerId),
      this.packageRepo.findByOrderId(orderId),
    ]);

    const sellerDeliverySummary = sellerPackages.map(p => ({
      deliveryId: p.id, // le deliveryId sera résolu via la delivery liée; on passe packageId ici
      status: p.status as 'DELIVERED' | 'IN_PROGRESS' | 'PENDING',
    }));

    return {
      sellerDeliverySummary,
      allSellerDeliveriesDelivered: sellerPackages.every(p => p.status === 'DELIVERED'),
      allOrderDeliveriesDelivered: orderPackages.every(p => p.status === 'DELIVERED'),
    };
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

    await this.relayPointService.getOperationalRelayPointById(packageData.initialRelayPointId);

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

    // Travailler uniquement depuis les steps réels en BD — les calculatedRoutes ne sont
    // plus accessibles ni fiables après la création du package
    const existingSteps = await this.stepManagementService.getStepsInOrder(delivery.id);
    if (existingSteps.length === 0) {
      throw new BadRequestException(
        'No delivery steps found for this package. Route was not properly initialized at payment time.'
      );
    }

    const preview = await this.previewRelayPointChangeFromSteps(packageData, existingSteps, dto.newInitialRelayPointId);
    const currentState = this.extractCurrentStateFromSteps(packageData, existingSteps);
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
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `LBP-${dateStr}-${random}`;
  }

  /**
   * Extrait l'état courant (relay point initial + coût vendeur) depuis les steps réels en BD.
   */
  private extractCurrentStateFromSteps(
    packageData: Package,
    steps: DeliveryStep[],
  ): { initialRelayPointId: string; sellerPriceFcfa: number } {
    const firstStep = steps[0];
    const initialRelayPointId =
      firstStep?.relayPointId
      ?? packageData.initialRelayPointId
      ?? '';

    const sellerPriceFcfa = steps.reduce(
      (sum, step) => sum + (step.paidBy === 'SELLER' ? (step.priceFcfa ?? 0) : 0),
      0,
    );

    return { initialRelayPointId, sellerPriceFcfa };
  }

  /**
   * Prévisualise le changement de relay point initial en se basant uniquement sur les steps BD.
   * Remplace previewInitialRelayPointChange qui utilisait les calculatedRoutes.
   */
  private async previewRelayPointChangeFromSteps(
    packageData: Package,
    existingSteps: DeliveryStep[],
    newInitialRelayPointId: string,
  ): Promise<InitialRelayPointChangeResult> {
    const firstStep = existingSteps[0];
    const originalInitialRelayPointId = firstStep?.relayPointId ?? packageData.initialRelayPointId;

    if (!originalInitialRelayPointId) {
      throw new BadRequestException('No initial relay point found in delivery steps');
    }

    const [originalInitialRelayPoint, newInitialRelayPoint] = await Promise.all([
      this.relayPointService.findById(originalInitialRelayPointId),
      this.relayPointService.getOperationalRelayPointById(newInitialRelayPointId),
    ]);

    if (!originalInitialRelayPoint || !newInitialRelayPoint) {
      throw new NotFoundException('Initial relay point not found');
    }

    if (originalInitialRelayPoint.city.trim().toLowerCase() !== newInitialRelayPoint.city.trim().toLowerCase()) {
      throw new BadRequestException('Initial relay point change must remain in the same city');
    }

    // Convertir les steps BD en RouteStep pour la manipulation et la réponse
    const currentRouteSteps = this.dbStepsToMinimalRouteSteps(existingSteps);
    const currentSellerPriceFcfa = this.extractCurrentStateFromSteps(packageData, existingSteps).sellerPriceFcfa;

    // Même relay point → retourner les steps avec les infos à jour
    if (newInitialRelayPointId === originalInitialRelayPointId) {
      return {
        steps: this.renumberRouteSteps(
          currentRouteSteps.map((step, index) =>
            index === 0
              ? {
                ...step,
                relayPoint: {
                  id: newInitialRelayPoint.id,
                  name: newInitialRelayPoint.name,
                  address: newInitialRelayPoint.address,
                  city: newInitialRelayPoint.city,
                },
              }
              : step,
          ),
        ),
        sellerPriceFcfa: currentSellerPriceFcfa,
        originalInitialRelayPointId,
      };
    }

    // Nouveau relay point : construire les steps ajustés
    const adjustedSteps: RouteStep[] = [
      {
        ...currentRouteSteps[0],
        relayPoint: {
          id: newInitialRelayPoint.id,
          name: newInitialRelayPoint.name,
          address: newInitialRelayPoint.address,
          city: newInitialRelayPoint.city,
        },
        priceFcfa: 0,
        paidBy: 'FREE' as PaidBy,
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
      const pricePerKm = this.extractPricePerKmFromSteps(existingSteps);
      if (!pricePerKm) {
        throw new BadRequestException(
          'No transporter pricing basis available in delivery steps. Cannot compute relay point change cost.'
        );
      }
      const connectionStep = await this.buildConnectionStep(
        pricePerKm,
        newInitialRelayPoint,
        originalInitialRelayPoint,
      );
      adjustedSteps.push(connectionStep);
      additionalSellerCostFcfa += connectionStep.priceFcfa;
    }

    adjustedSteps.push(...currentRouteSteps.slice(1));

    return {
      steps: this.renumberRouteSteps(adjustedSteps),
      sellerPriceFcfa: currentSellerPriceFcfa + additionalSellerCostFcfa,
      originalInitialRelayPointId,
    };
  }

  /**
   * Extrait pricePerKm depuis les pricingRefs d'un step INTRA_CITY_TRANSFER.
   * Cette valeur est stockée à { _pricePerKm: number } lors de createAllStepsFromRoute.
   */
  private extractPricePerKmFromSteps(steps: DeliveryStep[]): number | null {
    for (const step of steps) {
      const ref = (step.pricingRefs ?? []).find(r => typeof r['_pricePerKm'] === 'number');
      if (ref) return ref['_pricePerKm'] as number;
    }
    return null;
  }

  /**
   * Convertit des DeliveryStep (BD) en InternalRouteStep (format pricing service) minimal.
   * Préserve _handlerType/_recipientType pour que mapRouteStepToCreateStepData puisse
   * recréer les steps TRANSPORTER fidèlement (round-trip dans changeInitialRelayPoint).
   * _pricePerKm est filtré des pricingRefs (c'est une clé interne).
   */
  private dbStepsToMinimalRouteSteps(steps: DeliveryStep[]): RouteStep[] {
    return steps.map((step, index) => {
      const pricePerKm = (step.pricingRefs ?? []).find(r => typeof r['_pricePerKm'] === 'number')?._pricePerKm as number | undefined;
      const cleanPricingRefs = (step.pricingRefs ?? []).filter(r => typeof r['_pricePerKm'] !== 'number') as any;

      if (step.handlerType === 'SELLER' && step.recipientType === 'RELAY_POINT') {
        return {
          step: index + 1,
          type: 'SELLER_DEPOSIT' as StepType,
          description: step.description ?? '',
          relayPoint: step.relayPointId
            ? { id: step.relayPointId, name: '', address: '', city: '' }
            : undefined,
          priceFcfa: step.priceFcfa ?? 0,
          paidBy: step.paidBy as PaidBy,
          pricingRefs: cleanPricingRefs,
        } satisfies RouteStep;
      }

      if (step.handlerType === 'RELAY_POINT' && step.recipientType === 'BUYER') {
        return {
          step: index + 1,
          type: 'BUYER_PICKUP' as StepType,
          description: step.description ?? '',
          relayPoint: step.relayPointId
            ? { id: step.relayPointId, name: '', address: '', city: '' }
            : undefined,
          priceFcfa: step.priceFcfa ?? 0,
          paidBy: step.paidBy as PaidBy,
          pricingRefs: cleanPricingRefs,
        } satisfies RouteStep;
      }

      // Tous les autres cas (RELAY_POINT→TRANSPORTER, TRANSPORTER→RELAY_POINT, RELAY_POINT→RELAY_POINT)
      // Stocke les types réels dans _handlerType/_recipientType pour le round-trip.
      const internal: InternalRouteStep = {
        step: index + 1,
        type: 'INTRA_CITY_TRANSFER' as StepType,
        description: step.description ?? '',
        from: { id: step.handlerId, name: '', city: '' },
        to: { id: step.recipientId, name: '', city: '' },
        priceFcfa: step.priceFcfa ?? 0,
        paidBy: step.paidBy as PaidBy,
        pricePerKm,
        pricingRefs: cleanPricingRefs,
        _handlerType: step.handlerType as InternalRouteStep['_handlerType'],
        _recipientType: step.recipientType as InternalRouteStep['_recipientType'],
      };
      return internal;
    });
  }

  /**
   * Construit le step de connexion intra-ville entre deux relay points.
   * Utilisé quand le vendeur change de relay point vers une autre agence.
   */
  private async buildConnectionStep(
    pricePerKm: number,
    newInitialRelayPoint: any,
    originalInitialRelayPoint: any,
  ): Promise<RouteStep> {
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
      priceFcfa: Math.round(distance.distanceKm * pricePerKm),
      paidBy: 'SELLER',
      distanceKm: distance.distanceKm,
      distanceText: distance.distanceText,
      pricePerKm,
      pricingRefs: [],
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

    // Pour les steps convertis depuis la BD (InternalRouteStep) : préserver les types réels
    const internal = step as InternalRouteStep;
    const handlerType = internal._handlerType ?? 'RELAY_POINT';
    const recipientType = internal._recipientType ?? 'RELAY_POINT';

    const handlerId = step.from?.id
      || packageData.initialRelayPointId
      || packageData.finalRelayPointId
      || packageData.sellerId;
    const recipientId = step.to?.id || packageData.finalRelayPointId || packageData.buyerId;

    // relayPointId = le relay point impliqué dans ce step (handler ou recipient), si applicable
    const relayPointId = handlerType === 'RELAY_POINT'
      ? handlerId
      : recipientType === 'RELAY_POINT'
        ? recipientId
        : undefined;

    return {
      handlerType: handlerType as 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT',
      handlerId,
      recipientType: recipientType as 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT',
      recipientId,
      relayPointId,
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
