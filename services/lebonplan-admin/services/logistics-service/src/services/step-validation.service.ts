import { Injectable, ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { BusinessCapabilitiesService, BusinessCapability } from './business-capabilities.service';
import { StepManagementService } from './step-management.service';
import { DeliveryService } from './delivery.service';
import { HandlerType } from '../dto/delivery-step.dto';
import { LoggerService } from '@lebonplan/shared-logging';

@Injectable()
export class StepValidationService {
  constructor(
    private readonly businessCapabilitiesService: BusinessCapabilitiesService,
    private readonly stepManagementService: StepManagementService,
    private readonly deliveryService: DeliveryService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Point unique d'autorisation pour la création d'étapes
   * Détermine si un utilisateur peut créer une étape et retourne ses capabilities
   */
  async validateUserCanCreateStep(
    userId: string,
    deliveryId: string,
    stepData: any,
    userRoles: string[]
  ): Promise<{ authorized: boolean; reason?: string; capabilities: BusinessCapability[] }> {
    
    this.logger.info('Validating user authorization for step creation', {
      userId,
      deliveryId,
      userRoles,
      hasHandlerData: !!(stepData.handlerType && stepData.handlerId)
    });

    // Vérifier que la delivery existe
    const delivery = await this.deliveryService.findById(deliveryId);
    if (!delivery) {
      throw new NotFoundException([`Delivery ${deliveryId} not found`]);
    }

    const isAdmin = userRoles.includes('admin');
    
    // Admin peut tout faire (bypass capabilities)
    if (isAdmin) {
      return { authorized: true, capabilities: [] };
    }

    // User normal - déterminer capabilities
    const capabilities = await this.businessCapabilitiesService.determineBusinessCapabilities(userId, deliveryId, false);
    
    if (capabilities.length === 0) {
      return { 
        authorized: false, 
        reason: 'Vous n\'avez aucune autorisation sur cette delivery',
        capabilities: []
      };
    }

    // Vérifier que l'utilisateur peut ajouter des étapes
    const canAddSteps = capabilities.includes('TRANSPORTER') || capabilities.includes('RELAY_POINT_REPRESENTATIVE');
    
    if (!canAddSteps) {
      return {
        authorized: false,
        reason: 'Seuls les transporteurs et représentants de points relais peuvent ajouter des étapes',
        capabilities
      };
    }

    this.logger.info('User authorized for step creation', { userId, capabilities });
    return { authorized: true, capabilities };
  }

  /**
   * Valide la contrainte RELAY_POINT vers RELAY_POINT
   */
  validateRelayPointToRelayPointConstraint(
    handlerType: HandlerType,
    recipientType: HandlerType,
    context: { deliveryId: string }
  ): { valid: boolean; errors?: string[] } {
    
    this.logger.info('Validating RELAY_POINT to RELAY_POINT constraint', {
      handlerType,
      recipientType,
      deliveryId: context.deliveryId
    });

    // Règle principale : RELAY_POINT ne peut pas transporter vers RELAY_POINT
    if (handlerType === HandlerType.RELAY_POINT && recipientType === HandlerType.RELAY_POINT) {
      return {
        valid: false,
        errors: [
          'Configuration impossible : un point relais ne peut pas transporter vers un autre point relais. ' +
          'Les points relais sont des lieux de stockage temporaire, pas des transporteurs. ' +
          'Suggestion : utilisez un transporteur (TRANSPORTER) pour acheminer vers le point relais de destination.'
        ]
      };
    }

    // Autres règles métier peuvent être ajoutées ici
    // Ex: BUYER ne peut pas être handler dans certains cas, etc.

    this.logger.info('RELAY_POINT to RELAY_POINT constraint validation passed');
    return { valid: true };
  }

  /**
   * Valide les règles d'immutabilité pour l'insertion d'étapes
   */
  async validateStepImmutability(
    deliveryId: string,
    insertAfterStepId?: string
  ): Promise<{ valid: boolean; errors?: string[] }> {
    
    this.logger.info('Validating step immutability', {
      deliveryId,
      insertAfterStepId
    });

    // Vérifier si la livraison est terminée
    if (await this.isDeliveryCompleted(deliveryId)) {
      return {
        valid: false,
        errors: ["Aucune modification possible : livraison terminée (colis remis à l'acheteur)"]
      };
    }

    // Si pas d'insertAfterStepId, insertion à la fin - toujours autorisée
    if (!insertAfterStepId) {
      return { valid: true };
    }

    // Vérifier les règles d'insertion pour une position spécifique
    const steps = await this.stepManagementService.getStepsInOrder(deliveryId);
    const insertIndex = steps.findIndex(s => s.id === insertAfterStepId);

    if (insertIndex === -1) {
      return {
        valid: false,
        errors: [`Étape de référence ${insertAfterStepId} non trouvée`]
      };
    }

    const nextStep = steps[insertIndex + 1];

    // Ne peut pas insérer avant une étape terminée
    if (nextStep && this.isFinalStatus(nextStep.status)) {
      return {
        valid: false,
        errors: ["Impossible d'insérer avant une étape terminée (COMPLETED/FAILED/SKIPPED)"]
      };
    }

    // Ne peut pas insérer dans une zone figée (étapes finales consécutives)
    const previousStep = steps[insertIndex];
    if (!this.canInsertAfterStep(previousStep, steps, insertIndex)) {
      return {
        valid: false,
        errors: ["Impossible d'insérer car la chaîne contient des étapes terminées après ce point"]
      };
    }

    this.logger.info('Step immutability validation passed');
    return { valid: true };
  }

  /**
   * Vérifie si la livraison est terminée (acheteur a reçu le colis)
   */
  private async isDeliveryCompleted(deliveryId: string): Promise<boolean> {
    const steps = await this.stepManagementService.getStepsInOrder(deliveryId);
    
    const isCompleted = steps.some((step: any) =>
      step.recipient_type === 'BUYER' && step.status === 'completed'
    );
    
    return isCompleted;
  }

  /**
   * Vérifie si un status est final
   */
  private isFinalStatus(status: string): boolean {
    return ['failed', 'skipped', 'completed'].includes(status);
  }

  /**
   * Vérifie si on peut insérer après une étape selon les règles d'immutabilité
   */
  private canInsertAfterStep(step: any, allSteps: any[], index: number): boolean {
    // Si l'étape n'est pas dans un état final, insertion toujours autorisée
    if (!this.isFinalStatus(step.status)) {
      return true;
    }

    // Si l'étape est dans un état final, vérifier qu'il n'y a pas d'états finaux après
    for (let i = index + 1; i < allSteps.length; i++) {
      if (this.isFinalStatus(allSteps[i].status)) {
        return false; // États finaux trouvés après, insertion interdite
      }
    }
    
    return true; // Pas d'états finaux après, insertion autorisée
  }
}