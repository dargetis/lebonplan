import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Res,
  HttpStatus,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Req,
  Query
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response } from 'express';
import { Package } from '../database/schema';
import { PackageService } from '../services/package.service';
import { TrackingService } from '../services/tracking.service';
import { QRCodeService } from '../services/qrcode.service';
import { StepManagementService } from '../services/step-management.service';
import { DeliveryService } from '../services/delivery.service';
import { RelayPointService } from '../services/relay-point.service';
import { TransporterService } from '../services/transporter.service';
import {
  CreatePackageDto,
  PackageResponseDto,
  TrackingResponseDto,
  PackageStatus,
  DeliveryInfoDto,
  InitiateDeliveryDto,
  ChangeInitialRelayPointDto,
  ChangeInitialRelayPointResponseDto,
  ScanQRCodeDto,
  ScanQRCodeResponseDto,
  ManualScanDto,
  InitiateDeliveryResponseDto
} from '../dto/package.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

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

@ApiTags('Packages')
@ApiBearerAuth('access-token')
@Controller('packages')
export class PackageController {
  constructor(
    private readonly packageService: PackageService,
    private readonly trackingService: TrackingService,
    private readonly qrCodeService: QRCodeService,
    private readonly stepManagementService: StepManagementService,
    private readonly deliveryService: DeliveryService,
    private readonly relayPointService: RelayPointService,
    private readonly transporterService: TransporterService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) { }

  @Post()
  @ApiOperation({
    summary: 'Créer un colis (package) manuellement',
    description: '**Créer un nouveau colis physique avec génération automatique de QR code sécurisé**\n\n' +
      '🔗 **Relation avec les livraisons :** Un colis créé déclenchera automatiquement la création d\'une livraison (delivery) associée.\n\n' +
      '📦 **Package (Colis) :** Entité physique et support technique contenant :\n' +
      '- Code de tracking unique (format: LBP-YYYYMMDD-XXXXXX)\n' +
      '- Dimensions et poids\n' +
      '- QR code sécurisé pour le workflow de scan\n' +
      '- Références vers vendeur, acheteur et point relais final\n' +
      '- Un statut de synthèse dérivé de la progression logistique\n\n' +
      '🚚 **Workflow automatique :** Colis → Livraison → Étapes de livraison'
  })
  @ApiBody({ type: CreatePackageDto })
  @ApiResponse({
    status: 201,
    description: 'Package créé avec succès',
    type: PackageResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Données invalides'
  })
  async createPackage(
    @Body() createPackageDto: CreatePackageDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<PackageResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    try {
      logger.info('Creating package manually via API', {
        orderId: createPackageDto.orderId,
        userId: userId,
        requestPayload: JSON.stringify(createPackageDto),
        userInfo: JSON.stringify(user)
      });

      const createdPackageWithSteps = await this.packageService.createPackageFromDto(createPackageDto);

      // Extraire le package et les steps créés (évite race condition)
      const { _createdSteps, ...createdPackage } = createdPackageWithSteps as any;

      // Récupérer le delivery associé qui a été créé automatiquement avec ses steps
      const delivery = await this.deliveryService.findByPackageId(createdPackage.id);
      let deliveryInfo: DeliveryInfoDto | undefined = undefined;

      if (delivery) {
        // Utiliser les steps créés directement (pas de race condition)
        const steps = _createdSteps || [];

        deliveryInfo = {
          id: delivery.id,
          status: delivery.status,
          steps: steps.map(step => ({
            id: step.id,
            handlerType: step.handlerType,
            handlerId: step.handlerId,
            recipientType: step.recipientType,
            recipientId: step.recipientId,
            status: step.status,
            description: step.description || '',
            relayPointId: step.relayPointId || undefined,
            isMandatory: step.isMandatory,
            priceFcfa: step.priceFcfa ?? 0,
            paidBy: step.paidBy ?? 'FREE',
            pricingRefs: Array.isArray(step.pricingRefs) ? step.pricingRefs : [],
          })),
          estimatedEnd: delivery.estimatedEnd?.toISOString(),
          createdAt: delivery.createdAt.toISOString()
        };
      }

      logger.info('Package created successfully via API', {
        packageId: createdPackage.id,
        trackingCode: createdPackage.code,
        deliveryId: delivery?.id,
        stepsCount: deliveryInfo?.steps?.length || 0,
        userId
      });

      return {
        id: createdPackage.id,
        code: createdPackage.code,
        orderId: createdPackage.orderId,
        sellerId: createdPackage.sellerId,
        buyerId: createdPackage.buyerId,
        finalRelayPointId: createdPackage.finalRelayPointId,
        status: createdPackage.status as PackageStatus,
        weightGrams: createdPackage.weightGrams,
        heightCm: createdPackage.heightCm,
        widthCm: createdPackage.widthCm,
        description: createdPackage.description,
        qrCodePath: createdPackage.qrCodePath,
        delivery: deliveryInfo,
        createdAt: createdPackage.createdAt,
        updatedAt: createdPackage.updatedAt
      };
    } catch (error) {
      logger.error('FAILED to create package via API - DETAILED ERROR', {
        error: error.message,
        stack: error.stack,
        requestPayload: JSON.stringify(createPackageDto),
        userId,
        userInfo: JSON.stringify(user)
      });
      throw error;
    }
  }

  @Get(':trackingCode/tracking')
  @ApiOperation({
    summary: 'Suivi complet d\'un colis (package tracking)',
    description: '**Récupère l\'historique détaillé des événements de suivi via Pure LinkedList**\n\n' +
      '🔍 **Tracking (Suivi) :** Suivi en temps réel basé sur les étapes de livraison (delivery steps)\n\n' +
      '📊 **Informations retournées :**\n' +
      '- Statut de suivi dérivé des delivery steps\n' +
      '- Localisation courante (point relais, transporteur)\n' +
      '- Historique chronologique de toutes les étapes franchies\n' +
      '- Estimation de livraison basée sur les étapes restantes\n\n' +
      '🔗 **Architecture :** Package → Delivery → Delivery Steps (LinkedList) → Events de tracking\n' +
      '💡 **La vérité métier du flux reste portée par les delivery steps ; le package sert de support technique et de résumé.**\n\n' +
      '💡 **Chaque événement correspond à une étape de livraison complétée par scan QR**'
  })
  @ApiParam({
    name: 'trackingCode',
    description: 'Code de tracking unique du package (format: LBP-YYYYMMDD-XXXXXX)',
    example: 'LBP-20250811-ABC123'
  })
  @ApiResponse({
    status: 200,
    description: 'Informations de suivi récupérées',
    type: TrackingResponseDto
  })
  @ApiResponse({
    status: 404,
    description: 'Package non trouvé'
  })
  async getPackageTracking(
    @Param('trackingCode') trackingCode: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<TrackingResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting package tracking via API', {
      trackingCode,
      userId
    });

    const tracking = await this.trackingService.getPackageTracking(trackingCode);
    if (!tracking) {
      throw new NotFoundException(`Package with tracking code ${trackingCode} not found`);
    }

    return {
      packageId: tracking.packageId,
      trackingCode: tracking.trackingCode,
      currentStatus: tracking.currentStatus,
      currentLocation: tracking.currentLocation,
      estimatedDelivery: tracking.estimatedDelivery,
      events: tracking.events.map(event => ({
        step: event.step,
        status: event.status,
        timestamp: event.timestamp,
        location: event.location,
        scannerId: event.scannerId,
        scannerRole: event.scannerRole,
        estimatedNext: event.estimatedNext || undefined
      })),
      lastUpdate: tracking.lastUpdate
    };
  }

  @Get('by-order/:orderId')
  @ApiOperation({
    summary: 'Get packages by order ID',
    description: 'Retrieves all packages associated with an order (one package per seller)'
  })
  @ApiParam({
    name: 'orderId',
    description: 'Order ID',
    type: String
  })
  @ApiResponse({
    status: 200,
    description: 'Packages retrieved successfully',
    type: [PackageResponseDto]
  })
  @ApiResponse({
    status: 404,
    description: 'Order not found or no packages found'
  })
  async getPackagesByOrderId(
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<PackageResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting packages by order ID', { orderId, userId });

    const packages = await this.packageService.getPackagesByOrderId(orderId);
    if (packages.length === 0) {
      throw new NotFoundException(`No packages found for order ${orderId}`);
    }

    return packages.map(pkg => ({
      id: pkg.id,
      code: pkg.code,
      orderId: pkg.orderId,
      sellerId: pkg.sellerId,
      buyerId: pkg.buyerId,
      status: pkg.status as PackageStatus,
      weightGrams: pkg.weightGrams,
      heightCm: pkg.heightCm,
      widthCm: pkg.widthCm,
      description: pkg.description,
      qrCodePath: pkg.qrCodePath,
      initialRelayPointId: pkg.initialRelayPointId,
      finalRelayPointId: pkg.finalRelayPointId,
      createdAt: pkg.createdAt,
      updatedAt: pkg.updatedAt
    }));
  }

  @Get('by-order/:orderId/tracking')
  @ApiOperation({
    summary: 'Get tracking information for all packages in an order',
    description: 'Retrieves tracking information for all packages associated with an order'
  })
  @ApiParam({
    name: 'orderId',
    description: 'Order ID',
    type: String
  })
  @ApiResponse({
    status: 200,
    description: 'Tracking information retrieved successfully',
    type: [TrackingResponseDto]
  })
  @ApiResponse({
    status: 404,
    description: 'Order not found or no packages found'
  })
  async getPackagesTrackingByOrderId(
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<TrackingResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting packages tracking by order ID', { orderId, userId });

    const packages = await this.packageService.getPackagesByOrderId(orderId);
    if (packages.length === 0) {
      throw new NotFoundException(`No packages found for order ${orderId}`);
    }

    const trackingResults = await Promise.all(
      packages.map(pkg => this.trackingService.getPackageTracking(pkg.code))
    );

    return trackingResults
      .filter(tracking => tracking !== null)
      .map(tracking => ({
        packageId: tracking.packageId,
        trackingCode: tracking.trackingCode,
        currentStatus: tracking.currentStatus,
        currentLocation: tracking.currentLocation,
        estimatedDelivery: tracking.estimatedDelivery,
        events: tracking.events.map(event => ({
          step: event.step,
          status: event.status,
          timestamp: event.timestamp,
          location: event.location,
          scannerId: event.scannerId,
          scannerRole: event.scannerRole,
          estimatedNext: event.estimatedNext || undefined
        })),
        lastUpdate: tracking.lastUpdate
      }));
  }

  @Get('by-seller/:sellerId')
  @ApiOperation({
    summary: 'Get packages by seller ID',
    description: 'Retrieves all packages for a specific seller'
  })
  @ApiParam({
    name: 'sellerId',
    description: 'Seller ID',
    type: String
  })
  @ApiResponse({
    status: 200,
    description: 'Packages retrieved successfully',
    type: [PackageResponseDto]
  })
  async getPackagesBySellerId(
    @Param('sellerId') sellerId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<PackageResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting packages by seller ID', { sellerId, userId });

    const packages = await this.packageService.getPackagesBySellerId(sellerId);

    return packages.map(pkg => ({
      id: pkg.id,
      code: pkg.code,
      orderId: pkg.orderId,
      sellerId: pkg.sellerId,
      buyerId: pkg.buyerId,
      status: pkg.status as PackageStatus,
      weightGrams: pkg.weightGrams,
      heightCm: pkg.heightCm,
      widthCm: pkg.widthCm,
      description: pkg.description,
      qrCodePath: pkg.qrCodePath,
      initialRelayPointId: pkg.initialRelayPointId,
      finalRelayPointId: pkg.finalRelayPointId,
      createdAt: pkg.createdAt,
      updatedAt: pkg.updatedAt
    }));
  }

  @Get('by-buyer/:buyerId')
  @ApiOperation({
    summary: 'Get packages by buyer ID',
    description: 'Retrieves all packages for a specific buyer'
  })
  @ApiParam({
    name: 'buyerId',
    description: 'Buyer ID',
    type: String
  })
  @ApiResponse({
    status: 200,
    description: 'Packages retrieved successfully',
    type: [PackageResponseDto]
  })
  async getPackagesByBuyerId(
    @Param('buyerId') buyerId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<PackageResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting packages by buyer ID', { buyerId, userId });

    const packages = await this.packageService.getPackagesByBuyerId(buyerId);

    return packages.map(pkg => ({
      id: pkg.id,
      code: pkg.code,
      orderId: pkg.orderId,
      sellerId: pkg.sellerId,
      buyerId: pkg.buyerId,
      status: pkg.status as PackageStatus,
      weightGrams: pkg.weightGrams,
      heightCm: pkg.heightCm,
      widthCm: pkg.widthCm,
      description: pkg.description,
      qrCodePath: pkg.qrCodePath,
      initialRelayPointId: pkg.initialRelayPointId,
      finalRelayPointId: pkg.finalRelayPointId,
      createdAt: pkg.createdAt,
      updatedAt: pkg.updatedAt
    }));
  }

  @Get(':trackingCode/qrcode')
  @ApiOperation({
    summary: 'Télécharger le QR code d\'un package',
    description: 'Récupère l\'image QR code sécurisé pour un code de tracking donné'
  })
  @ApiParam({
    name: 'trackingCode',
    description: 'Code de tracking unique du package',
    example: 'LBP-20250811-ABC123'
  })
  @ApiResponse({
    status: 200,
    description: 'Image QR code',
    content: {
      'image/png': {
        schema: {
          type: 'string',
          format: 'binary'
        }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Package ou QR code non trouvé'
  })
  async getPackageQRCode(
    @Param('trackingCode') trackingCode: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Res() res: Response
  ): Promise<void> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting package QR code via API', {
      trackingCode,
      userId
    });

    const qrCodePayload = await this.qrCodeService.getQRCodeBinary(trackingCode);
    if (!qrCodePayload) {
      throw new NotFoundException(`Package not found: ${trackingCode}`);
    }

    res.setHeader('Content-Type', qrCodePayload.contentType || 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="qr-${trackingCode}.png"`);
    res.send(qrCodePayload.content);

    logger.info('QR code served successfully', { trackingCode, path: qrCodePayload.reference });
  }

  // Endpoint PUT ':id/status' supprimé - utiliser POST 'scan' pour le workflow QR code

  @Get('at-relay-point/:relayPointId')
  @ApiOperation({
    summary: 'Obtenir les livraisons d’un point relais en vue colis',
    description: '**Récupère les livraisons du point relais sous forme de liste de colis avec disclosure des étapes**\n\n' +
      '📦 **Pour la page /my-relay-point (Relay Point Representative)**\n\n' +
      '📋 **Retourne :**\n' +
      '- Les colis actuellement attendus / présents / sortis du point relais\n' +
      '- L\'historique des colis passés par ce point\n\n' +
      '🔍 **Query params :**\n' +
      '- `status`: "current", "history", ou "all" (défaut: "current")\n\n' +
      '🔐 **Permissions :**\n' +
      '- Le représentant ne peut consulter que son propre point relais\n' +
      '- Les admins peuvent consulter tous les points relais'
  })
  @ApiParam({
    name: 'relayPointId',
    description: 'ID du point relais',
    example: 'relay-point-uuid-v4'
  })
  @ApiResponse({
    status: 200,
    description: 'Packages du point relais récupérés avec succès'
  })
  @ApiResponse({
    status: 403,
    description: 'Accès refusé - Vous ne pouvez consulter que vos propres points relais'
  })
  async getPackagesAtRelayPoint(
    @Param('relayPointId') relayPointId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('status') statusFilter?: 'current' | 'history' | 'all'
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting packages at relay point', { relayPointId, userId, statusFilter });

    const relayPoint = await this.relayPointService.getRelayPointById(relayPointId);

    // Verify user manages this relay point (except for admin)
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin) {
      if (relayPoint.representantId !== userId) {
        throw new ForbiddenException('Vous ne pouvez consulter que vos propres points relais');
      }
    }

    if (!['approved', 'exempt'].includes(relayPoint.kycStatus) || relayPoint.status !== 'active') {
      throw new ForbiddenException(
        'Ce point relais existe mais il n’est pas opérationnel ou son KYC n’est pas validé',
      );
    }

    if (relayPoint.kycStatus === 'exempt') {
      try {
        await this.relayPointService.getOperationalRelayPointById(relayPointId);
      } catch {
        throw new ForbiddenException(
          'Ce point relais existe mais son agence n’est pas opérationnelle',
        );
      }
    }

    const packages = await this.packageService.getRelayPointDeliverySummaries(
      relayPointId,
      statusFilter || 'current'
    );

    logger.info('Packages at relay point retrieved', {
      relayPointId,
      userId,
      packagesCount: packages.length,
      statusFilter
    });

    return packages;
  }

  @Post('scan')
  @ApiOperation({
    summary: 'Scanner un QR code de colis (package scan)',
    description: '**Valide et traite le scan d\'un QR code sécurisé pour faire avancer la livraison**\n\n' +
      '📱 **Workflow de scan :** Point central du processus de livraison LeBonPlan\n\n' +
      '🔄 **Processus automatique :**\n' +
      '1. Décryptage et validation du QR code sécurisé\n' +
      '2. Vérification des permissions de l\'utilisateur pour l\'étape courante\n' +
      '3. Progression automatique vers l\'étape suivante (Pure LinkedList)\n' +
      '4. Publication d\'événements Kafka (PACKAGE_STEP_COMPLETED, PACKAGE_STEP_STARTED)\n' +
      '5. Mise à jour du statut du colis et de la livraison\n\n' +
      '🔗 **Relation avec livraisons :** Chaque scan fait progresser une étape de livraison (delivery step)\n\n' +
      '👥 **Acteurs autorisés :** Vendeur, Acheteur, Responsable point relais, Transporteur'
  })
  @ApiBody({ type: ScanQRCodeDto })
  @ApiResponse({
    status: 200,
    description: 'Scan traité avec succès',
    type: ScanQRCodeResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'QR code invalide ou étape non autorisée'
  })
  @ApiResponse({
    status: 403,
    description: 'Utilisateur non autorisé pour cette action'
  })
  @ApiResponse({
    status: 404,
    description: 'Package ou delivery non trouvé'
  })
  async scanPackageQRCode(
    @Body() scanDto: ScanQRCodeDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<ScanQRCodeResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Processing QR code scan', {
      userId,
      hasQrCode: !!scanDto.qrCode,
      location: scanDto.location
    });

    const packageIdFromQr = await this.qrCodeService.validateAndDecryptQRCode(scanDto.qrCode);
    if (!packageIdFromQr) {
      throw new BadRequestException('QR code invalide ou expiré');
    }
    const packageData = await this.packageService.getPackageById(packageIdFromQr);

    return this.processScanWorkflow(packageIdFromQr, packageData, userId, scanDto.location, req);
  }

  @Post('manual-scan')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Prise en charge par saisie du code de tracking',
    description: 'Même workflow que le scan QR (étape courante, permissions, avancement, Kafka). Le code est envoyé tel quel (normalisation LBP côté frontend uniquement).'
  })
  @ApiBody({ type: ManualScanDto })
  @ApiResponse({ status: 200, description: 'Prise en charge traitée', type: ScanQRCodeResponseDto })
  @ApiResponse({ status: 400, description: 'Code invalide' })
  @ApiResponse({ status: 403, description: 'Non autorisé pour cette étape' })
  @ApiResponse({ status: 404, description: 'Package ou delivery non trouvé' })
  async manualScan(
    @Body() manualScanDto: ManualScanDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<ScanQRCodeResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Processing manual scan', {
      userId,
      trackingCode: manualScanDto.trackingCode,
      location: manualScanDto.location
    });

    const code = manualScanDto.trackingCode.trim();
    if (!code) {
      throw new BadRequestException('Code de tracking requis');
    }
    const packageData = await this.packageService.getPackageByTrackingCode(code);
    return this.processScanWorkflow(packageData.id, packageData, userId, manualScanDto.location, req);
  }

  /**
   * Workflow commun après résolution du package (QR décrypté ou code saisi).
   * Récupère la delivery, l'étape courante, vérifie les permissions, avance, publie Kafka, retourne la réponse.
   */
  private async processScanWorkflow(
    packageId: string,
    packageData: Package,
    userId: string,
    location: string | undefined,
    req: any
  ): Promise<ScanQRCodeResponseDto> {
    const logger = req.logger || this.logger;

    try {
      const delivery = await this.deliveryService.findByPackageId(packageId);

      if (!delivery) {
        throw new NotFoundException('Delivery non trouvée pour ce package');
      }

      // 3. Trouver l'étape courante
      const currentStep = await this.stepManagementService.findCurrentStep(delivery.id);
      if (!currentStep) {
        throw new BadRequestException('Aucune étape active trouvée pour ce package');
      }

      // 4. Vérifier les permissions de l'utilisateur pour cette étape
      const canUserScan = await this.validateUserPermissionForStep(userId, currentStep);
      if (!canUserScan) {
        throw new ForbiddenException(
          `Vous n'êtes pas autorisé à scanner ce package à l'étape "${currentStep.description}"`
        );
      }

      logger.info('User authorized for step scan', {
        userId,
        stepId: currentStep.id,
        stepDescription: currentStep.description
      });

      // 5. Avancer à l'étape suivante via Pure LinkedList
      const nextStep = await this.stepManagementService.advanceToNextStep(delivery.id);

      // 6. Publier événement Kafka de transition
      const eventPayload = {
        packageId,
        deliveryId: delivery.id,
        orderId: packageData.orderId,
        sellerId: packageData.sellerId,
        buyerId: packageData.buyerId,
        previousStepId: currentStep.id,
        previousStepDescription: currentStep.description,
        previousStepHandlerId: currentStep.handlerId,
        previousStepRecipientType: currentStep.recipientType,
        previousStepRecipientId: currentStep.recipientId,
        previousStepHandlerType: currentStep.handlerType,
        previousStepRelayPointId: currentStep.relayPointId || null,
        previousStepPriceFcfa: currentStep.priceFcfa ?? 0,
        previousStepPaidBy: currentStep.paidBy ?? 'FREE',
        previousStepPricingRefs: currentStep.pricingRefs ?? [],
        nextStepId: nextStep?.id || null,
        nextStepDescription: nextStep?.description || null,
        nextStepHandlerId: nextStep?.handlerId || null,
        nextStepHandlerType: nextStep?.handlerType || null,
        nextStepRecipientType: nextStep?.recipientType || null,
        nextStepRecipientId: nextStep?.recipientId || null,
        nextStepRelayPointId: nextStep?.relayPointId || null,
        nextStepPriceFcfa: nextStep?.priceFcfa ?? 0,
        nextStepPaidBy: nextStep?.paidBy ?? 'FREE',
        nextStepPricingRefs: nextStep?.pricingRefs ?? [],
        scannerId: userId,
        scannerRole: this.getUserBusinessRole(userId, currentStep),
        location,
        timestamp: new Date()
      };

      try {
        await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].PACKAGE_STEP_COMPLETED, eventPayload);

        if (nextStep) {
          await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].PACKAGE_STEP_STARTED, {
            ...eventPayload,
            stepId: nextStep.id,
            stepDescription: nextStep.description
          });
        } else {
          // Package livré seulement si l'acheteur final scanne (dernière étape)
          if (currentStep.recipientType === 'BUYER') {
            const completionFlags = await this.packageService.getDeliveryCompletionFlags(
              packageData.orderId,
              packageData.sellerId
            );
            await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED, {
              packageId,
              deliveryId: delivery.id,
              orderId: packageData.orderId,
              sellerId: packageData.sellerId,
              buyerId: packageData.buyerId,
              depositCity: packageData.depositCity,
              completedAt: new Date(),
              deliveredAt: new Date().toISOString(),
              finalScannerId: userId,
              trackingCode: packageData.code,
              relayPointId: packageData.finalRelayPointId || null,
              sellerDeliverySummary: completionFlags.sellerDeliverySummary,
              allSellerDeliveriesDelivered: completionFlags.allSellerDeliveriesDelivered,
              allOrderDeliveriesDelivered: completionFlags.allOrderDeliveriesDelivered,
            });
            logger.info('Package marked as delivered - buyer final scan completed', { packageId, trackingCode: packageData.code });
          } else {
            logger.warn('Final step completed but not by buyer - package not marked as delivered', {
              packageId,
              currentStepRecipientType: currentStep.recipientType
            });
          }
        }

      } catch (kafkaError) {
        logger.error('Failed to publish step transition events',
          kafkaError instanceof Error ? kafkaError : new Error(String(kafkaError)),
          { packageId, stepId: currentStep.id }
        );
        // Ne pas faire échouer l'opération principale
      }

      logger.info('Building response with nextStep debug', {
        nextStepIsNull: nextStep === null,
        nextStepValue: nextStep?.id || 'NULL'
      });

      const response: any = {
        success: true,
        packageId,
        trackingCode: packageData.code,
        currentStep: {
          id: currentStep.id,
          description: currentStep.description,
          status: 'completed'
        },
        message: nextStep
          ? `Étape "${currentStep.description}" complétée. Prochaine étape: "${nextStep.description}"`
          : `Package livré ! Étape finale "${currentStep.description}" complétée.`
      };

      // Ajouter nextStep seulement s'il existe
      if (nextStep) {
        response.nextStep = {
          id: nextStep.id,
          description: nextStep.description,
          handlerType: nextStep.handlerType,
          recipientType: nextStep.recipientType
        };
      }

      logger.info('QR scan processed successfully', {
        packageId,
        completedStepId: currentStep.id,
        nextStepId: nextStep?.id || 'COMPLETED',
        userId
      });

      return response;

    } catch (error) {
      logger.error('Scan workflow failed',
        error instanceof Error ? error : new Error(String(error)),
        { userId, packageId, location }
      );
      throw error;
    }
  }

  /**
   * Valider que l'utilisateur peut scanner à cette étape
   * Vérifie qui doit scanner selon le workflow: 
   * - Le recipientType scan pour recevoir le package
   */
  private async validateUserPermissionForStep(userId: string, step: any): Promise<boolean> {
    try {
      this.logger.info('Permission validation debug', {
        userId,
        stepId: step.id,
        stepRecipientType: step.recipientType,
        stepHandlerType: step.handlerType,
        stepRelayPointId: step.relayPointId,
        stepDescription: step.description
      });

      // Le recipient scan pour confirmer la réception
      switch (step.recipientType) {
        case 'SELLER':
          // Les vendeurs utilisent l'endpoint initiate-delivery, pas le scan QR
          this.logger.warn('Seller attempted to scan QR code - should use initiate-delivery instead', { userId, stepId: step.id });
          return false;

        case 'BUYER': {
          // L'utilisateur doit être l'acheteur du package
          const buyerDelivery = await this.deliveryService.findById(step.deliveryId);
          if (!buyerDelivery) {
            this.logger.warn('Buyer validation: delivery not found', { stepDeliveryId: step.deliveryId });
            return false;
          }
          const buyerPkg = await this.packageService.getPackageById(buyerDelivery.packageId);
          this.logger.info('Buyer validation debug', {
            userId,
            packageBuyerId: buyerPkg.buyerId,
            packageId: buyerPkg.id,
            deliveryId: buyerDelivery.id,
            matches: buyerPkg.buyerId === userId
          });
          return buyerPkg.buyerId === userId;
        }

        case 'RELAY_POINT': {
          // L'utilisateur doit être le représentant du relay point
          if (!step.relayPointId) return false;
          const relayPoint = await this.relayPointService.getOperationalRelayPointById(step.relayPointId);
          return relayPoint?.representantId === userId;
        }

        case 'TRANSPORTER': {
          // L'utilisateur doit être le transporteur représentant assigné à cette étape
          // Dans le nouveau système, recipientId contient l'ID du transporteur et userId est le représentant
          if (!step.recipientId) return false;

          // Vérifier que l'utilisateur est le représentant du transporteur 
          const transporter = await this.transporterService.getOperationalTransporterById(step.recipientId);
          this.logger.info('Transporter validation debug', {
            userId,
            stepRecipientId: step.recipientId,
            transporterRepresentantId: transporter?.representantId,
            matches: transporter?.representantId === userId
          });
          return transporter?.representantId === userId;
        }

        default:
          return false;
      }
    } catch (error) {
      this.logger.error('Permission validation failed',
        error instanceof Error ? error : new Error(String(error)),
        { userId, stepId: step.id }
      );
      return false;
    }
  }

  @Post(':id/initiate-delivery')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Initier la livraison d\'un package (vendeur uniquement)',
    description: '**Permet au vendeur de démarrer le processus de livraison**\n\n' +
      '🚀 **Workflow d\'initiation :** activation de la première étape déjà confirmée\n\n' +
      '🔄 **Processus automatique :**\n' +
      '1. Validation que l\'utilisateur est le vendeur du package\n' +
      '2. Vérification que le point relais initial a déjà été confirmé\n' +
      '3. Activation de la première étape de delivery\n' +
      '4. Publication d\'événements Kafka (DELIVERY_INITIATED)\n\n' +
      '👤 **Accès :** Vendeur uniquement (propriétaire du package)'
  })
  @ApiParam({
    name: 'id',
    description: 'ID du package à initier',
    example: 'package-uuid-v4'
  })
  @ApiBody({ type: InitiateDeliveryDto })
  @ApiResponse({
    status: 201,
    description: 'Livraison initiée avec succès',
    type: InitiateDeliveryResponseDto
  })
  @ApiResponse({
    status: 403,
    description: 'Accès refusé - seul le vendeur peut initier la livraison'
  })
  @ApiResponse({
    status: 404,
    description: 'Package non trouvé'
  })
  @ApiResponse({
    status: 400,
    description: 'Point relais invalide ou livraison déjà initiée'
  })
  async initiateDelivery(
    @Param('id') packageId: string,
    @Body() dto: InitiateDeliveryDto,
    @CurrentUser() user: AuthPayload,
    @Res() res: Response
  ): Promise<void> {
    const logger = this.logger;

    try {
      logger.info('Initiating package delivery', {
        packageId,
        initialRelayPointId: dto.initialRelayPointId
      });

      // Créer la méthode dans le service
      const result = await this.packageService.initiateDelivery(packageId, dto, String(user.id));

      logger.info('Package delivery initiated successfully', {
        packageId,
        deliveryId: result.deliveryId,
        initialStepId: result.initialStep.id
      });

      res.status(HttpStatus.CREATED).json(result);
    } catch (error) {
      logger.error(
        'Failed to initiate package delivery',
        error instanceof Error ? error : new Error(String(error)),
        {
          packageId,
          sellerId: user.id,
          requestedInitialRelayPointId: dto.initialRelayPointId,
          ...toErrorMeta(error),
        }
      );
      throw error;
    }
  }

  @Post(':id/initial-relay-point')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Prévisualiser ou confirmer le changement du point relais initial vendeur',
    description: 'Le vendeur ajuste son point de départ réel après paiement. En mode preview, aucun effet de bord. En mode confirm, les steps finaux de la delivery sont persistés.'
  })
  @ApiBody({ type: ChangeInitialRelayPointDto })
  @ApiResponse({
    status: 200,
    description: 'Prévisualisation ou confirmation effectuée',
    type: ChangeInitialRelayPointResponseDto
  })
  async changeInitialRelayPoint(
    @Param('id') packageId: string,
    @Body() dto: ChangeInitialRelayPointDto,
    @CurrentUser() user: AuthPayload,
  ): Promise<ChangeInitialRelayPointResponseDto> {
    return this.packageService.changeInitialRelayPoint(
      packageId,
      dto,
      String(user.id),
    );
  }

  /**
   * Déterminer le rôle business de l'utilisateur pour cette étape
   */
  private getUserBusinessRole(userId: string, step: any): string {
    // Le rôle est déterminé par le type de recipient de l'étape
    // puisque l'utilisateur a été validé comme ayant la permission
    return step.recipientType;
  }
}
