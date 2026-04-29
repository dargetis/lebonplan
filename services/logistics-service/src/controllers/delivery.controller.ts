import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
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
  ApiBearerAuth
} from '@nestjs/swagger';
import { StepManagementService } from '../services/step-management.service';
import { StepValidationService } from '../services/step-validation.service';
import { DeliveryActorResolutionService } from '../services/delivery-actor-resolution.service';
import { BusinessCapabilitiesService, BusinessCapability } from '../services/business-capabilities.service';
import { OwnershipValidationService } from '../services/ownership-validation.service';
import { DeliveryService } from '../services/delivery.service';
import { TrackingService } from '../services/tracking.service';
import { PackageService } from '../services/package.service';
import { RelayPointService } from '../services/relay-point.service';
import { TransporterRepository } from '../repositories/transporter.repository';
import { TransportAssignmentService } from '../services/transport-assignment.service';
import {
  AddStepDto,
  UpdateStepDto,
  DeliveryStepResponseDto,
  DeliveryRouteResponseDto,
  StepType,
  HandlerType
} from '../dto/delivery-step.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

@ApiTags('Deliveries')
@ApiBearerAuth('access-token')
@Controller('deliveries')
export class DeliveryController {
  constructor(
    private readonly stepManagementService: StepManagementService,
    private readonly stepValidationService: StepValidationService,
    private readonly deliveryActorResolutionService: DeliveryActorResolutionService,
    private readonly businessCapabilitiesService: BusinessCapabilitiesService,
    private readonly deliveryService: DeliveryService,
    private readonly packageService: PackageService,
    private readonly trackingService: TrackingService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService,
    private readonly transporterRepo: TransporterRepository,
    private readonly transportAssignmentService: TransportAssignmentService,
  ) { }

  @Post(':id/steps')
  @ApiOperation({
    summary: 'Ajouter une étape à une livraison (delivery step)',
    description: '**Ajouter dynamiquement une étape intermédiaire dans le workflow de livraison**\n\n' +
      '🚚 **Delivery (Livraison) :** Processus logistique complet d\'un colis du vendeur à l\'acheteur\n\n' +
      '📋 **Delivery Step (Étape de livraison) :** Unité atomique du workflow avec :\n' +
      '- Handler (acteur qui initie) : SELLER, BUYER, TRANSPORTER, RELAY_POINT\n' +
      '- Recipient (acteur qui reçoit) : SELLER, BUYER, TRANSPORTER, RELAY_POINT\n' +
      '- Statut : pending → active → completed\n' +
      '- Liens LinkedList (previousStepId, nextStepId)\n\n' +
      '🔗 **Architecture Pure LinkedList :** Permet insertion/suppression flexible d\'étapes\n\n' +
      '🔐 **Permissions :** Validation ownership selon les business capabilities de l\'utilisateur'
  })
  @ApiParam({
    name: 'id',
    description: 'ID de la delivery',
    example: 'delivery-uuid-v4'
  })
  @ApiBody({ type: AddStepDto })
  @ApiResponse({
    status: 201,
    description: 'Étape ajoutée avec succès',
    type: DeliveryStepResponseDto
  })
  @ApiResponse({
    status: 403,
    description: 'Utilisateur non autorisé pour cette action'
  })
  @ApiResponse({
    status: 404,
    description: 'Delivery non trouvée'
  })
  @ApiResponse({
    status: 400,
    description: 'Données invalides ou contraintes violées'
  })
  // NOUVELLE MÉTHODE addStep REFACTORISÉE
  async addStep(
    @Param('id') deliveryId: string,
    @Body() stepData: AddStepDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<DeliveryStepResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Adding step to delivery', {
      deliveryId,
      userId,
      stepType: stepData.type,
      hasRelayPoint: !!stepData.relayPointId,
      hasCustomLocation: !!stepData.customLocation,
    });

    try {
      // ===============================
      // PHASE 1: VALIDATION DES DONNÉES D'ENTRÉE
      // ===============================

      // Validation structurelle de base
      if (!stepData.relayPointId && !stepData.customLocation) {
        throw new BadRequestException(['Une étape doit avoir soit un relayPointId soit une customLocation']);
      }

      // Validation selon le rôle utilisateur
      const isAdmin = user.roles.includes('admin');
      if (isAdmin) {
        // Admin DOIT fournir toutes les données explicitement
        if (!stepData.handlerType || !stepData.handlerId) {
          throw new BadRequestException(['Admin doit spécifier handlerType et handlerId explicitement']);
        }
        if (!stepData.recipientType || !stepData.recipientId) {
          throw new BadRequestException(['Admin doit spécifier recipientType et recipientId explicitement']);
        }
      } else {
        // User normal - recipient toujours obligatoire
        if (!stepData.recipientType || !stepData.recipientId) {
          throw new BadRequestException(['recipientType et recipientId sont obligatoires']);
        }
      }

      // ===============================
      // PHASE 2: POINT UNIQUE D'AUTORISATION
      // ===============================

      const authResult = await this.stepValidationService.validateUserCanCreateStep(
        userId,
        deliveryId,
        stepData,
        user.roles
      );

      if (!authResult.authorized) {
        throw new ForbiddenException([authResult.reason]);
      }

      // ===============================  
      // PHASE 3: RÉSOLUTION + VALIDATIONS MÉTIER ENCAPSULÉES
      // ===============================

      // Résolution stupide des entités (données garanties valides par Phase 1)
      const resolved = await this.deliveryActorResolutionService.resolveStepActors(
        userId,
        stepData,
        authResult.capabilities
      );

      // Validation des règles métier
      const relayPointContraintCheckResult = this.stepValidationService.validateRelayPointToRelayPointConstraint(
        resolved.handlerType,
        resolved.recipientType,
        { deliveryId }
      );
      if (!relayPointContraintCheckResult.valid) {
        throw new BadRequestException(relayPointContraintCheckResult.errors);
      }

      // Validation de l'immutabilité
      const immutabilityResult = await this.stepValidationService.validateStepImmutability(
        deliveryId,
        stepData.insertAfterStepId
      );
      if (!immutabilityResult.valid) {
        throw new BadRequestException(immutabilityResult.errors);
      }

      // Déterminer la position d'insertion
      let insertAfterStepId = stepData.insertAfterStepId;
      if (!insertAfterStepId) {
        // Par défaut, insérer avant la dernière étape (récupération par l'acheteur)
        const steps = await this.stepManagementService.getStepsInOrder(deliveryId);
        const lastStep = steps[steps.length - 1];
        if (lastStep && steps.length > 1) {
          insertAfterStepId = steps[steps.length - 2].id; // Avant la dernière étape
        }
      }

      // Création de l'étape
      const newStep = await this.stepManagementService.insertStepBetween(
        insertAfterStepId || null,
        null, // Le service déterminera automatiquement le nextStepId
        {
          handlerType: resolved.handlerType,
          handlerId: resolved.handlerId,
          recipientType: resolved.recipientType,
          recipientId: resolved.recipientId,
          description: stepData.description || 'Étape intermédiaire ajoutée',
          relayPointId: stepData.relayPointId,
          customLocation: stepData.customLocation,
          isMandatory: false
        },
        deliveryId
      );

      // Publier événement Kafka
      try {
        await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].DELIVERY_STEP_ADDED, {
          deliveryId,
          stepId: newStep.id,
          handlerType: resolved.handlerType,
          recipientType: resolved.recipientType,
          userId
        });
        logger.info('Kafka event sent for step creation', { stepId: newStep.id });
      } catch (kafkaError) {
        logger.warn('Failed to send Kafka event for step creation', kafkaError, { stepId: newStep.id });
        // Ne pas faire échouer la requête pour un problème Kafka
      }

      logger.info('Step added successfully', {
        stepId: newStep.id,
        deliveryId,
        handlerType: resolved.handlerType,
        recipientType: resolved.recipientType
      });

      return {
        id: newStep.id,
        deliveryId: newStep.deliveryId,
        handlerType: newStep.handlerType as HandlerType,
        handlerId: newStep.handlerId,
        recipientType: newStep.recipientType as HandlerType,
        recipientId: newStep.recipientId,
        description: newStep.description,
        status: newStep.status,
        isMandatory: newStep.isMandatory,
        relayPointId: newStep.relayPointId,
        customLocation: newStep.customLocation,
        startedAt: newStep.startedAt,
        completedAt: newStep.completedAt,
        estimatedArrival: undefined, // Pas de propriété dans le schéma DB
        position: 0 // Calculé dynamiquement, pas stocké en DB
      };

    } catch (error) {
      logger.error('Failed to add step', error, { deliveryId, userId });
      throw error;
    }
  }

  @Put(':id/steps/:stepId')
  @ApiOperation({
    summary: 'Modifier une étape de livraison (delivery step)',
    description: '**Modifier les détails d\'une étape existante dans le workflow de livraison**\n\n' +
      '✏️ **Modification d\'étape :** Permet d\'ajuster les paramètres avant exécution\n\n' +
      '🔒 **Contraintes de modification :**\n' +
      '- Seulement les étapes en statut PENDING peuvent être modifiées\n' +
      '- Les étapes obligatoires (isMandatory=true) ne peuvent pas être modifiées\n' +
      '- Validation ownership selon les business capabilities\n\n' +
      '📝 **Propriétés modifiables :**\n' +
      '- Description personnalisée de l\'étape\n' +
      '- Localisation custom (customLocation)\n' +
      '- Point relais de destination (relayPointId)\n\n' +
      '🔗 **Impact :** Les modifications affectent le workflow mais pas la structure LinkedList'
  })
  @ApiParam({
    name: 'id',
    description: 'ID de la delivery',
    example: 'delivery-uuid-v4'
  })
  @ApiParam({
    name: 'stepId',
    description: 'ID de l\'étape à modifier',
    example: 'step-uuid-v4'
  })
  @ApiBody({ type: UpdateStepDto })
  @ApiResponse({
    status: 200,
    description: 'Étape modifiée avec succès',
    type: DeliveryStepResponseDto
  })
  @ApiResponse({
    status: 403,
    description: 'Utilisateur non autorisé pour cette action'
  })
  @ApiResponse({
    status: 404,
    description: 'Delivery ou étape non trouvée'
  })
  @ApiResponse({
    status: 400,
    description: 'Étape ne peut pas être modifiée (déjà commencée ou terminée)'
  })
  async updateStep(
    @Param('id') deliveryId: string,
    @Param('stepId') stepId: string,
    @Body() updateData: UpdateStepDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<DeliveryStepResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Updating delivery step', {
      deliveryId,
      stepId,
      userId,
      updateData
    });

    try {
      // 1. Vérifier que l'étape existe et appartient à la delivery
      const step = await this.stepManagementService.findStepById(stepId);
      if (!step || step.deliveryId !== deliveryId) {
        throw new NotFoundException(`Step ${stepId} not found in delivery ${deliveryId}`);
      }

      // 2. Vérifier que l'étape peut être modifiée
      if (step.status !== 'pending') {
        throw new BadRequestException('Seules les étapes en statut PENDING peuvent être modifiées');
      }

      if (step.isMandatory) {
        throw new BadRequestException('Les étapes obligatoires ne peuvent pas être modifiées');
      }

      // 3. Déterminer capabilities et valider permissions
      const isAdmin = user.roles.includes('admin');
      const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId, isAdmin);

      if (!isAdmin && capabilities.length === 0) {
        throw new ForbiddenException('Vous n\'avez aucune autorisation sur cette delivery');
      }

      // 4. Valider permissions spécifiques pour modification
      this.validatePermissionsForStepModification(capabilities, step, isAdmin, userId);

      // 5. Appliquer les modifications
      const updatedStep = await this.stepManagementService.updateStep(stepId, {
        description: updateData.description,
        customLocation: updateData.customLocation,
        relayPointId: updateData.relayPointId,
        // Note: estimatedArrival pourrait être ajouté au schéma si nécessaire
      });

      if (!updatedStep) {
        throw new NotFoundException(`Failed to update step ${stepId}`);
      }

      // 6. Publier événement Kafka
      try {
        await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].DELIVERY_STEP_UPDATED, {
          deliveryId,
          stepId,
          updatedBy: userId,
          capabilities,
          changes: updateData,
          timestamp: new Date()
        });
      } catch (kafkaError) {
        logger.error('Failed to publish step updated event',
          kafkaError instanceof Error ? kafkaError : new Error(String(kafkaError)),
          { deliveryId, stepId }
        );
      }

      logger.info('Step updated successfully', {
        deliveryId,
        stepId,
        userId,
        capabilities
      });

      return this.mapToStepResponseDto(updatedStep, 0);

    } catch (error) {
      logger.error('Failed to update delivery step',
        error instanceof Error ? error : new Error(String(error)),
        { deliveryId, stepId, userId, updateData }
      );
      throw error;
    }
  }

  @Delete(':id/steps/:stepId')
  @ApiOperation({
    summary: 'Supprimer une étape de delivery',
    description: 'Permet aux acteurs autorisés de supprimer une étape non-obligatoire et non commencée'
  })
  @ApiParam({
    name: 'id',
    description: 'ID de la delivery',
    example: 'delivery-uuid-v4'
  })
  @ApiParam({
    name: 'stepId',
    description: 'ID de l\'étape à supprimer',
    example: 'step-uuid-v4'
  })
  @ApiResponse({
    status: 200,
    description: 'Étape supprimée avec succès',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Step removed successfully' },
        deliveryId: { type: 'string' },
        stepId: { type: 'string' }
      }
    }
  })
  @ApiResponse({
    status: 403,
    description: 'Utilisateur non autorisé pour cette action'
  })
  @ApiResponse({
    status: 404,
    description: 'Delivery ou étape non trouvée'
  })
  @ApiResponse({
    status: 400,
    description: 'Étape ne peut pas être supprimée (obligatoire ou déjà commencée)'
  })
  async removeStep(
    @Param('id') deliveryId: string,
    @Param('stepId') stepId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<{ success: boolean; message: string; deliveryId: string; stepId: string }> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Removing delivery step', {
      deliveryId,
      stepId,
      userId
    });

    try {
      // 1. Vérifier que l'étape existe et appartient à la delivery
      const step = await this.stepManagementService.findStepById(stepId);
      if (!step || step.deliveryId !== deliveryId) {
        throw new NotFoundException(`Step ${stepId} not found in delivery ${deliveryId}`);
      }

      // 2. Déterminer capabilities et valider permissions
      const isAdmin = user.roles.includes('admin');
      const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId, isAdmin);

      if (!isAdmin && capabilities.length === 0) {
        throw new ForbiddenException('Vous n\'avez aucune autorisation sur cette delivery');
      }

      // 3. Valider permissions pour suppression
      this.validatePermissionsForStepDeletion(capabilities, step, isAdmin, userId);

      // 4. Supprimer via StepManagementService (maintient l'intégrité LinkedList)
      await this.stepManagementService.removeStep(stepId);

      // 5. Publier événement Kafka
      try {
        await this.kafkaProducer.emit(KAFKA_EVENTS['logistics-service'].DELIVERY_STEP_REMOVED, {
          deliveryId,
          stepId,
          removedBy: userId,
          capabilities,
          timestamp: new Date()
        });
      } catch (kafkaError) {
        logger.error('Failed to publish step removed event',
          kafkaError instanceof Error ? kafkaError : new Error(String(kafkaError)),
          { deliveryId, stepId }
        );
      }

      logger.info('Step removed successfully', {
        deliveryId,
        stepId,
        userId,
        capabilities
      });

      return {
        success: true,
        message: 'Step removed successfully',
        deliveryId,
        stepId
      };

    } catch (error) {
      logger.error('Failed to remove delivery step',
        error instanceof Error ? error : new Error(String(error)),
        { deliveryId, stepId, userId }
      );
      throw error;
    }
  }

  @Get('my-steps')
  @ApiOperation({
    summary: 'Obtenir mes delivery steps (transporteur)',
    description: '**Récupère les étapes de livraison où le transporteur est impliqué (handler ou recipient)**\n\n' +
      '🚚 **Pour la page /my-deliveries (Transporter)**\n\n' +
      '📋 **Retourne :**\n' +
      '- Les colis actuellement en charge (status: pending, active)\n' +
      '- L\'historique des livraisons (status: completed, failed, skipped)\n\n' +
      '🔍 **Query params :**\n' +
      '- `status`: "current", "history", ou "all" (défaut: "all")\n' +
      '- `transporterId`: optionnel — si fourni, ne retourne que les steps de ce transporteur (doit appartenir au user)'
  })
  @ApiResponse({
    status: 200,
    description: 'Steps du transporteur récupérées avec succès'
  })
  async getMyDeliverySteps(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('status') statusFilter?: 'current' | 'history' | 'all',
    @Query('transporterId') transporterId?: string
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting my delivery steps for transporter', { userId, statusFilter, transporterId });

    const myTransporters = await this.transporterRepo.findEligibleByRepresentantId(userId);

    if (myTransporters.length === 0) {
      logger.warn('No transporters found for user', { userId });
      return [];
    }

    let transporterIds: string[];
    if (transporterId) {
      const belongs = myTransporters.some(t => t.id === transporterId);
      if (!belongs) {
        logger.warn('Transporter does not belong to user', { userId, transporterId });
        return [];
      }
      transporterIds = [transporterId];
    } else {
      transporterIds = myTransporters.map(t => t.id);
    }

    logger.info('Found transporters for user', { userId, transporterIds });

    const steps = await this.deliveryService.getStepsByTransporterIds(
      transporterIds,
      statusFilter || 'all'
    );

    logger.info('Delivery steps retrieved for transporter', {
      userId,
      transporterCount: transporterIds.length,
      stepsCount: steps.length,
      statusFilter
    });

    return steps;
  }

  @Get('my-packages')
  @ApiOperation({
    summary: 'Obtenir mes livraisons en vue colis (transporteur)',
    description:
      '**Récupère les livraisons du transporteur sous forme de liste de colis, avec disclosure des étapes**\n\n' +
      '🚚 **Pour la page /my-deliveries (Transporter)**\n\n' +
      '🔍 **Query params :**\n' +
      '- `status`: "current", "history", ou "all" (défaut: "current")\n' +
      '- `transporterId`: optionnel — si fourni, ne retourne que les colis de ce transporteur (doit appartenir au user)',
  })
  @ApiResponse({
    status: 200,
    description: 'Vue colis du transporteur récupérée avec succès',
  })
  async getMyDeliveryPackages(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('status') statusFilter?: 'current' | 'history' | 'all',
    @Query('transporterId') transporterId?: string,
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting my delivery packages for transporter', { userId, statusFilter, transporterId });

    const myTransporters = await this.transporterRepo.findEligibleByRepresentantId(userId);
    if (myTransporters.length === 0) {
      logger.warn('No transporters found for user while building package view', { userId });
      return [];
    }

    let transporterIds: string[];
    if (transporterId) {
      const belongs = myTransporters.some((item) => item.id === transporterId);
      if (!belongs) {
        logger.warn('Transporter does not belong to user for package view', { userId, transporterId });
        return [];
      }
      transporterIds = [transporterId];
    } else {
      transporterIds = myTransporters.map((item) => item.id);
    }

    const summaries = await this.deliveryService.getPackageSummariesByTransporterIds(
      transporterIds,
      statusFilter || 'current',
    );

    logger.info('Delivery package summaries retrieved for transporter', {
      userId,
      transporterCount: transporterIds.length,
      deliveriesCount: summaries.length,
      statusFilter,
    });

    return summaries;
  }

  @Get('transport-tasks')
  @ApiOperation({
    summary: 'Lister les transports relay-to-relay prenable par un transporteur',
    description:
      'Retourne les steps RELAY_POINT -> RELAY_POINT non agence que le transporteur courant peut prendre selon zones, capacite et disponibilite.',
  })
  async getTransportTasks(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('transporterId') transporterId?: string,
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting claimable transport tasks', { userId, transporterId });

    return this.transportAssignmentService.getClaimableTransportTasks(userId, transporterId);
  }

  @Post(':id/steps/:stepId/claim-transport')
  @ApiOperation({
    summary: 'Prendre en charge un transport relay-to-relay',
    description:
      'Permet a un transporteur eligible de claim un step RELAY_POINT -> RELAY_POINT hors autorite agence.',
  })
  async claimTransportTask(
    @Param('id') deliveryId: string,
    @Param('stepId') stepId: string,
    @Body() body: { transporterId: string },
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Claiming transport task', {
      deliveryId,
      stepId,
      transporterId: body.transporterId,
      userId,
    });

    if (!body.transporterId) {
      throw new BadRequestException('transporterId est requis');
    }

    return this.transportAssignmentService.claimTransportTask({
      userId,
      deliveryId,
      stepId,
      transporterId: body.transporterId,
    });
  }

  @Get('by-order/:orderId')
  @ApiOperation({
    summary: 'Get deliveries by order ID',
    description: 'Retrieves all deliveries associated with an order (one delivery per package, one package per seller)'
  })
  @ApiParam({
    name: 'orderId',
    description: 'Order ID',
    type: String
  })
  @ApiResponse({
    status: 200,
    description: 'Deliveries retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          packageId: { type: 'string' },
          status: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          startedAt: { type: 'string', format: 'date-time' },
          estimatedEnd: { type: 'string', format: 'date-time' },
          completedAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Order not found or no deliveries found'
  })
  async getDeliveriesByOrderId(
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting deliveries by order ID', { orderId, userId });

    const deliveries = await this.deliveryService.getDeliveriesByOrderId(orderId);
    if (deliveries.length === 0) {
      throw new NotFoundException(`No deliveries found for order ${orderId}`);
    }

    return deliveries;
  }

  @Get(':id/route')
  @ApiOperation({
    summary: 'Obtenir la route complète d\'une delivery',
    description: 'Récupère la route complète ordonnée via CTE récursive avec filtrage selon les permissions'
  })
  @ApiParam({
    name: 'id',
    description: 'ID de la delivery',
    example: 'delivery-uuid-v4'
  })
  @ApiResponse({
    status: 200,
    description: 'Route de delivery récupérée avec succès',
    type: DeliveryRouteResponseDto
  })
  @ApiResponse({
    status: 404,
    description: 'Delivery non trouvée'
  })
  async getRoute(
    @Param('id') deliveryId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<DeliveryRouteResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting delivery route', { deliveryId, userId });

    try {
      // 1. Vérifier que la delivery existe
      const delivery = await this.deliveryService.findById(deliveryId);
      if (!delivery) {
        throw new NotFoundException(`Delivery ${deliveryId} not found`);
      }

      // 2. Récupérer le package associé
      const packageData = await this.packageService.getPackageById(delivery.packageId);
      if (!packageData) {
        throw new NotFoundException(`Package ${delivery.packageId} not found`);
      }

      // 3. Déterminer capabilities pour filtrage
      const isAdmin = user.roles.includes('admin');
      const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId, isAdmin);

      // 4. Récupérer la route via CTE récursive
      const steps = await this.stepManagementService.getStepsInOrder(deliveryId);

      // 5. Calculer progression
      const totalSteps = steps.length;
      const completedSteps = steps.filter(step => step.status === 'completed').length;
      const progressPercentage = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

      // 6. Identifier étapes courante/suivante
      const currentStep = steps.find(step => step.status === 'active');
      const currentStepIndex = steps.findIndex(step => step.status === 'active');
      const nextStep = currentStepIndex >= 0 && currentStepIndex < steps.length - 1
        ? steps[currentStepIndex + 1]
        : null;

      // 7. Calculer estimation de livraison
      const estimatedDelivery = await this.trackingService.calculateEstimatedDelivery(deliveryId);

      // 8. Filtrer et mapper les étapes selon les permissions
      const filteredSteps = this.filterStepsForUser(steps, capabilities, isAdmin);
      const mappedSteps = filteredSteps.map((step, index) => this.mapToStepResponseDto(step, index + 1));

      const response: DeliveryRouteResponseDto = {
        deliveryId,
        packageId: delivery.packageId,
        trackingCode: packageData.code,
        status: delivery.status,
        steps: mappedSteps,
        totalSteps,
        completedSteps,
        progressPercentage,
        currentStep: currentStep ? this.mapToStepResponseDto(currentStep, currentStepIndex + 1) : undefined,
        nextStep: nextStep ? this.mapToStepResponseDto(nextStep, currentStepIndex + 2) : undefined,
        estimatedDelivery: estimatedDelivery || undefined
      };

      logger.info('Delivery route retrieved', {
        deliveryId,
        userId,
        totalSteps,
        visibleSteps: mappedSteps.length,
        capabilities
      });

      return response;

    } catch (error) {
      logger.error('Failed to get delivery route',
        error instanceof Error ? error : new Error(String(error)),
        { deliveryId, userId }
      );
      throw error;
    }
  }


  /**
   * Méthodes privées de validation et mapping
   */


  private validatePermissionsForStepModification(
    capabilities: BusinessCapability[],
    step: any,
    isAdmin: boolean,
    userId: string
  ): void {
    if (isAdmin) {
      return; // Admin peut tout modifier
    }

    // Seul le créateur de l'étape ou un transporteur peut la modifier
    const canModify = step.handlerId === userId ||
      capabilities.includes('TRANSPORTER') ||
      capabilities.includes('RELAY_POINT_REPRESENTATIVE');

    if (!canModify) {
      throw new ForbiddenException('Vous ne pouvez modifier que vos propres étapes');
    }
  }

  private validatePermissionsForStepDeletion(
    capabilities: BusinessCapability[],
    step: any,
    isAdmin: boolean,
    userId: string
  ): void {
    if (isAdmin) {
      return; // Admin peut tout supprimer
    }

    // Mêmes règles que pour la modification
    this.validatePermissionsForStepModification(capabilities, step, isAdmin, userId);
  }


  private filterStepsForUser(steps: any[], capabilities: BusinessCapability[], isAdmin: boolean): any[] {
    if (isAdmin) {
      return steps; // Admin voit tout
    }

    // Pour l'instant, tous les utilisateurs autorisés voient toutes les étapes
    // Possibilité d'ajouter un filtrage plus granulaire selon les besoins métier
    return steps;
  }

  private mapToStepResponseDto(step: any, position: number): DeliveryStepResponseDto {
    return {
      id: step.id,
      deliveryId: step.deliveryId,
      handlerType: step.handlerType as HandlerType,
      handlerId: step.handlerId,
      recipientType: step.recipientType as HandlerType,
      recipientId: step.recipientId,
      description: step.description,
      status: step.status,
      isMandatory: step.isMandatory,
      relayPointId: step.relayPointId,
      customLocation: step.customLocation,
      startedAt: step.startedAt,
      completedAt: step.completedAt,
      estimatedArrival: step.estimatedArrival,
      position
    };
  }
}
