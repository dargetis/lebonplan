import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ValidationPipe,
  UsePipes,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Req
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
import { BusinessCapabilitiesService, BusinessCapability } from '../services/business-capabilities.service';
import { OwnershipValidationService } from '../services/ownership-validation.service';
import { DeliveryService } from '../services/delivery.service';
import { TrackingService } from '../services/tracking.service';
import { PackageService } from '../services/package.service';
import { RelayPointService } from '../services/relay-point.service';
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
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class DeliveryController {
  constructor(
    private readonly stepManagementService: StepManagementService,
    private readonly businessCapabilitiesService: BusinessCapabilitiesService,
    private readonly ownershipValidationService: OwnershipValidationService,
    private readonly deliveryService: DeliveryService,
    private readonly packageService: PackageService,
    private readonly relayPointService: RelayPointService,
    private readonly trackingService: TrackingService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) {}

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
      hasCustomLocation: !!stepData.customLocation
    });

    try {
      // 1. Vérifier que la delivery existe
      const delivery = await this.deliveryService.findById(deliveryId);
      if (!delivery) {
        throw new NotFoundException(`Delivery ${deliveryId} not found`);
      }

      // 2. Déterminer les capabilities business de l'utilisateur
      const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId);
      
      // 3. Vérifier que l'utilisateur a des permissions ou est admin
      const isAdmin = user.roles.includes('admin');
      if (!isAdmin && capabilities.length === 0) {
        throw new ForbiddenException('Vous n\'avez aucune autorisation sur cette delivery');
      }

      // 4. Valider les permissions pour l'ajout d'étape selon les capabilities
      await this.validatePermissionsForStepCreation(capabilities, stepData, isAdmin, userId, deliveryId);

      // 5. Validation des données métier
      if (!stepData.relayPointId && !stepData.customLocation) {
        throw new BadRequestException('Une étape doit avoir soit un relayPointId soit une customLocation');
      }

      if (stepData.type !== StepType.INTERMEDIATE) {
        throw new BadRequestException('Seules les étapes INTERMEDIATE peuvent être ajoutées dynamiquement');
      }

      // 6. Déterminer la position d'insertion
      let insertAfterStepId = stepData.insertAfterStepId;
      if (!insertAfterStepId) {
        // Par défaut, insérer avant la dernière étape (récupération par l'acheteur)
        const steps = await this.stepManagementService.getStepsInOrder(deliveryId);
        const lastStep = steps[steps.length - 1];
        if (lastStep && steps.length > 1) {
          insertAfterStepId = steps[steps.length - 2].id; // Avant la dernière étape
        }
      }

      // 7. Créer l'étape via StepManagementService
      const newStep = await this.stepManagementService.insertStepBetween(
        insertAfterStepId || null,
        null, // Le service déterminera automatiquement le nextStepId
        {
          handlerType: this.determineHandlerTypeFromCapabilities(capabilities, isAdmin),
          handlerId: userId,
          recipientType: stepData.relayPointId ? 'RELAY_POINT' : 'TRANSPORTER',
          recipientId: stepData.relayPointId || userId,
          description: stepData.description || 'Étape intermédiaire ajoutée',
          relayPointId: stepData.relayPointId,
          customLocation: stepData.customLocation,
          isMandatory: false
        },
        deliveryId
      );

      // 8. Publier événement Kafka
      try {
        await this.kafkaProducer.emit(KAFKA_EVENTS.DELIVERY_STEP_ADDED, {
          deliveryId,
          stepId: newStep.id,
          addedBy: userId,
          capabilities,
          stepType: stepData.type,
          relayPointId: stepData.relayPointId,
          customLocation: stepData.customLocation,
          timestamp: new Date()
        });
      } catch (kafkaError) {
        logger.error('Failed to publish step added event', 
          kafkaError instanceof Error ? kafkaError : new Error(String(kafkaError)), 
          { deliveryId, stepId: newStep.id }
        );
        // Ne pas faire échouer l'opération principale
      }

      logger.info('Step added successfully', {
        deliveryId,
        stepId: newStep.id,
        userId,
        capabilities
      });

      return this.mapToStepResponseDto(newStep, 0); // Position sera recalculée lors de GET

    } catch (error) {
      logger.error('Failed to add step to delivery', 
        error instanceof Error ? error : new Error(String(error)), 
        { deliveryId, userId, stepData }
      );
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
      const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId);
      const isAdmin = user.roles.includes('admin');
      
      if (!isAdmin && capabilities.length === 0) {
        throw new ForbiddenException('Vous n\'avez aucune autorisation sur cette delivery');
      }

      // 4. Valider permissions spécifiques pour modification
      await this.validatePermissionsForStepModification(capabilities, step, isAdmin, userId);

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
        await this.kafkaProducer.emit(KAFKA_EVENTS.DELIVERY_STEP_UPDATED, {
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
      const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId);
      const isAdmin = user.roles.includes('admin');
      
      if (!isAdmin && capabilities.length === 0) {
        throw new ForbiddenException('Vous n\'avez aucune autorisation sur cette delivery');
      }

      // 3. Valider permissions pour suppression
      await this.validatePermissionsForStepDeletion(capabilities, step, isAdmin, userId);

      // 4. Supprimer via StepManagementService (maintient l'intégrité LinkedList)
      await this.stepManagementService.removeStep(stepId);

      // 5. Publier événement Kafka
      try {
        await this.kafkaProducer.emit(KAFKA_EVENTS.DELIVERY_STEP_REMOVED, {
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
      const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId);
      const isAdmin = user.roles.includes('admin');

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

  private async validatePermissionsForStepCreation(
    capabilities: BusinessCapability[],
    stepData: AddStepDto,
    isAdmin: boolean,
    userId: string,
    deliveryId: string
  ): Promise<void> {
    if (isAdmin) {
      return; // Admin peut tout faire
    }

    // Transporteurs et représentants de points relais peuvent ajouter des étapes intermédiaires
    const canAddSteps = capabilities.includes('TRANSPORTER') || 
                       capabilities.includes('RELAY_POINT_REPRESENTATIVE');

    if (!canAddSteps) {
      throw new ForbiddenException('Seuls les transporteurs et représentants de points relais peuvent ajouter des étapes');
    }

    // Validation spécifique selon le type d'acteur
    if (capabilities.includes('RELAY_POINT_REPRESENTATIVE') && stepData.relayPointId) {
      // Vérifier que le représentant gère bien ce point relais via le service de validation
      const isRelayPointOwner = await this.ownershipValidationService.validateSpecificRelayPointOwnership(
        userId, // userId du token @CurrentUser
        stepData.relayPointId
      );
      
      if (!isRelayPointOwner) {
        throw new ForbiddenException('Vous ne pouvez ajouter des étapes que pour vos propres points relais');
      }
    }
  }

  private async validatePermissionsForStepModification(
    capabilities: BusinessCapability[],
    step: any,
    isAdmin: boolean,
    userId: string
  ): Promise<void> {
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

  private async validatePermissionsForStepDeletion(
    capabilities: BusinessCapability[],
    step: any,
    isAdmin: boolean,
    userId: string
  ): Promise<void> {
    if (isAdmin) {
      return; // Admin peut tout supprimer
    }

    // Mêmes règles que pour la modification
    await this.validatePermissionsForStepModification(capabilities, step, isAdmin, userId);
  }

  private determineHandlerTypeFromCapabilities(capabilities: BusinessCapability[], isAdmin: boolean): HandlerType {
    if (isAdmin) {
      return HandlerType.TRANSPORTER; // Par défaut pour admin
    }

    if (capabilities.includes('TRANSPORTER')) {
      return HandlerType.TRANSPORTER;
    }
    
    if (capabilities.includes('RELAY_POINT_REPRESENTATIVE')) {
      return HandlerType.RELAY_POINT;
    }
    
    if (capabilities.includes('SELLER')) {
      return HandlerType.SELLER;
    }
    
    if (capabilities.includes('BUYER')) {
      return HandlerType.BUYER;
    }

    return HandlerType.TRANSPORTER; // Fallback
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