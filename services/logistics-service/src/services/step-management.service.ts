import { Injectable, BadRequestException, NotFoundException, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { deliverySteps, deliveries, packages, NewDeliveryStep, DeliveryStep } from '../database/schema';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { LoggerService } from '@lebonplan/shared-logging';
import { DeliveryStatus, resolveDeliveryStatusFromSteps } from './delivery-status.resolver';

export interface CreateStepData {
  handlerType: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
  handlerId: string;
  recipientType: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
  recipientId: string;
  isMandatory?: boolean;
  description?: string;
  relayPointId?: string;
  customLocation?: string;
  priceFcfa?: number;
  paidBy?: 'BUYER' | 'SELLER' | 'FREE';
  pricingRefs?: Array<Record<string, unknown>>;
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
export class StepManagementService {
  constructor(
    @Inject(DrizzleAsyncProvider) private db: NodePgDatabase<any>,
    private readonly logger: LoggerService
  ) { }

  /**
   * Créer une nouvelle étape à la fin de la chaîne
   */
  async createStep(deliveryId: string, stepData: CreateStepData): Promise<DeliveryStep> {
    this.logger.info('Creating new step', { deliveryId, stepData });

    return await this.db.transaction(async (tx) => {
      // Trouver la dernière étape de la chaîne
      const lastStep = await tx
        .select()
        .from(deliverySteps)
        .where(and(
          eq(deliverySteps.deliveryId, deliveryId),
          isNull(deliverySteps.nextStepId)
        ))
        .limit(1);

      const newStepData: NewDeliveryStep = {
        deliveryId,
        handlerType: stepData.handlerType,
        handlerId: stepData.handlerId,
        recipientType: stepData.recipientType,
        recipientId: stepData.recipientId,
        isMandatory: stepData.isMandatory || false,
        description: stepData.description,
        relayPointId: stepData.relayPointId,
        customLocation: stepData.customLocation,
        priceFcfa: stepData.priceFcfa ?? 0,
        paidBy: stepData.paidBy ?? 'FREE',
        pricingRefs: stepData.pricingRefs ?? [],
        previousStepId: lastStep[0]?.id || null,
        nextStepId: null
      };

      // Créer la nouvelle étape
      const result = await tx
        .insert(deliverySteps)
        .values(newStepData)
        .returning();
      const newStep = result[0];

      // Mettre à jour l'ancienne dernière étape pour pointer vers la nouvelle
      if (lastStep[0]) {
        await tx
          .update(deliverySteps)
          .set({ nextStepId: newStep.id })
          .where(eq(deliverySteps.id, lastStep[0].id));
      }

      this.logger.info('Step created successfully', {
        stepId: newStep.id,
        deliveryId
      });

      await this.syncDeliveryProjection(tx, deliveryId);

      return newStep;
    });
  }

  /**
   * Créer une étape initiale au début de la chaîne
   */
  async createInitialStep(deliveryId: string, stepData: CreateStepData): Promise<DeliveryStep> {
    this.logger.info('Creating initial step', { deliveryId, stepData });
    return await this.db.transaction(async (tx) => {
      // Trouver la première étape actuelle de la chaîne
      const firstStepResult = await tx
        .select()
        .from(deliverySteps)
        .where(and(
          eq(deliverySteps.deliveryId, deliveryId),
          isNull(deliverySteps.previousStepId)
        ))
        .limit(1);
      const currentFirstStep = firstStepResult[0] as DeliveryStep;

      const newStepData: NewDeliveryStep = {
        deliveryId,
        handlerType: stepData.handlerType,
        handlerId: stepData.handlerId,
        recipientType: stepData.recipientType,
        recipientId: stepData.recipientId,
        isMandatory: stepData.isMandatory || false,
        description: stepData.description,
        relayPointId: stepData.relayPointId,
        customLocation: stepData.customLocation,
        priceFcfa: stepData.priceFcfa ?? 0,
        paidBy: stepData.paidBy ?? 'FREE',
        pricingRefs: stepData.pricingRefs ?? [],
        previousStepId: null, // Cette étape devient la première
        nextStepId: currentFirstStep?.id || null // Elle pointe vers l'ancienne première étape
      };

      // Créer la nouvelle étape initiale
      const result = await tx
        .insert(deliverySteps)
        .values(newStepData)
        .returning();
      const newStep = result[0];

      // Mettre à jour l'ancienne première étape pour qu'elle pointe vers la nouvelle
      if (currentFirstStep) {
        await tx
          .update(deliverySteps)
          .set({ previousStepId: newStep.id })
          .where(eq(deliverySteps.id, currentFirstStep.id));
      }

      this.logger.info('Initial step created successfully', {
        deliveryId,
        stepId: newStep.id,
        previousFirstStepId: currentFirstStep?.id
      });

      await this.syncDeliveryProjection(tx, deliveryId);

      return newStep as DeliveryStep;
    });
  }

  /**
   * Insérer une étape entre deux étapes existantes
   */
  async insertStepBetween(
    previousStepId: string | null,
    nextStepId: string | null,
    stepData: CreateStepData,
    deliveryId: string
  ): Promise<DeliveryStep> {
    this.logger.info('Inserting step between', {
      previousStepId,
      nextStepId,
      deliveryId
    });

    // Validation d'immutabilité AVANT transaction
    await this.validateInsertionPoint(deliveryId, previousStepId);

    return await this.db.transaction(async (tx) => {
      // Valider que les étapes existent et sont adjacentes
      if (previousStepId && nextStepId) {
        const previousStep = await tx
          .select()
          .from(deliverySteps)
          .where(eq(deliverySteps.id, previousStepId))
          .limit(1);

        if (!previousStep[0] || previousStep[0].nextStepId !== nextStepId) {
          throw new BadRequestException('Les étapes ne sont pas adjacentes');
        }
      }

      const newStepData: NewDeliveryStep = {
        deliveryId,
        handlerType: stepData.handlerType,
        handlerId: stepData.handlerId,
        recipientType: stepData.recipientType,
        recipientId: stepData.recipientId,
        isMandatory: stepData.isMandatory || false,
        description: stepData.description,
        relayPointId: stepData.relayPointId,
        customLocation: stepData.customLocation,
        priceFcfa: stepData.priceFcfa ?? 0,
        paidBy: stepData.paidBy ?? 'FREE',
        pricingRefs: stepData.pricingRefs ?? [],
        previousStepId,
        nextStepId
      };

      // Créer la nouvelle étape
      const insertResult = await tx
        .insert(deliverySteps)
        .values(newStepData)
        .returning();
      const newStep = insertResult[0];

      // Mettre à jour les liens
      if (previousStepId) {
        await tx
          .update(deliverySteps)
          .set({ nextStepId: newStep.id })
          .where(eq(deliverySteps.id, previousStepId));
      }

      if (nextStepId) {
        await tx
          .update(deliverySteps)
          .set({ previousStepId: newStep.id })
          .where(eq(deliverySteps.id, nextStepId));
      }

      this.logger.info('Step inserted successfully', {
        stepId: newStep.id,
        deliveryId
      });

      await this.syncDeliveryProjection(tx, deliveryId);

      return newStep;
    });
  }

  /**
   * Supprimer une étape et reconnecter la chaîne
   */
  async removeStep(stepId: string): Promise<void> {
    this.logger.info('Removing step', { stepId });

    await this.db.transaction(async (tx) => {
      // Récupérer l'étape à supprimer
      const [stepToDelete] = await tx
        .select()
        .from(deliverySteps)
        .where(eq(deliverySteps.id, stepId))
        .limit(1);

      if (!stepToDelete) {
        throw new NotFoundException('Étape non trouvée');
      }

      if (stepToDelete.isMandatory) {
        throw new BadRequestException('Impossible de supprimer une étape obligatoire');
      }

      // Appliquer les règles de modification pour suppression
      if (!this.canModifyStep(stepToDelete as DeliveryStep)) {
        throw new BadRequestException("Impossible de supprimer une étape terminée (COMPLETED/FAILED/SKIPPED)");
      }

      // Reconnecter la chaîne
      if (stepToDelete.previousStepId && stepToDelete.nextStepId) {
        // Étape au milieu - connecter previous vers next
        await tx
          .update(deliverySteps)
          .set({ nextStepId: stepToDelete.nextStepId })
          .where(eq(deliverySteps.id, stepToDelete.previousStepId));

        await tx
          .update(deliverySteps)
          .set({ previousStepId: stepToDelete.previousStepId })
          .where(eq(deliverySteps.id, stepToDelete.nextStepId));
      } else if (stepToDelete.previousStepId) {
        // Dernière étape - previous devient la nouvelle fin
        await tx
          .update(deliverySteps)
          .set({ nextStepId: null })
          .where(eq(deliverySteps.id, stepToDelete.previousStepId));
      } else if (stepToDelete.nextStepId) {
        // Première étape - next devient le nouveau début
        await tx
          .update(deliverySteps)
          .set({ previousStepId: null })
          .where(eq(deliverySteps.id, stepToDelete.nextStepId));
      }

      // Supprimer l'étape
      await tx
        .delete(deliverySteps)
        .where(eq(deliverySteps.id, stepId));

      this.logger.info('Step removed successfully', { stepId });

      await this.syncDeliveryProjection(tx, stepToDelete.deliveryId);
    });
  }

  /**
   * Récupérer toutes les étapes dans l'ordre via CTE récursive
   */
  async getStepsInOrder(deliveryId: string): Promise<DeliveryStep[]> {
    this.logger.info('Getting steps in order', { deliveryId });

    // Debug: vérifier quelles deliveries existent dans la base
    const allStepsInDb = await this.db.select({ deliveryId: deliverySteps.deliveryId }).from(deliverySteps);
    const uniqueDeliveryIds = [...new Set(allStepsInDb.map(s => s.deliveryId))];
    this.logger.info('DEBUG: All delivery IDs in database:', {
      requestedDeliveryId: deliveryId,
      existingDeliveryIds: uniqueDeliveryIds,
      totalStepsInDb: allStepsInDb.length
    });

    // Debug: vérifier d'abord si des étapes existent pour cette delivery
    const directSteps = await this.db.select().from(deliverySteps).where(eq(deliverySteps.deliveryId, deliveryId));
    this.logger.info('DEBUG: Direct steps query result:', {
      deliveryId,
      stepsFound: directSteps.map(s => ({
        id: s.id,
        previousStepId: s.previousStepId,
        nextStepId: s.nextStepId,
        status: s.status
      })),
      totalFound: directSteps.length
    });

    // Debug: Test la première partie de la CTE séparément
    const firstStepOnly = await this.db.execute(sql`
      SELECT *, 1 as position 
      FROM delivery_steps 
      WHERE delivery_id = ${deliveryId} AND previous_step_id IS NULL
    `);
    /* this.logger.info('DEBUG: First step of CTE:', {
      deliveryId,
      firstStepFound: firstStepOnly,
      count: Array.isArray(firstStepOnly) ? firstStepOnly.length : 0
    }); */

    const result = await this.db.execute(sql`
      WITH RECURSIVE step_chain AS (
        -- Première étape (pas de previous)
        SELECT *, 1 as position 
        FROM delivery_steps 
        WHERE delivery_id = ${deliveryId} AND previous_step_id IS NULL
        
        UNION ALL
        
        -- Étapes suivantes
        SELECT ds.*, sc.position + 1
        FROM delivery_steps ds
        JOIN step_chain sc ON ds.previous_step_id = sc.id
      )
      SELECT * FROM step_chain ORDER BY position
    `);

    const steps = Array.isArray(result) ? result : (result?.rows || []);

    this.logger.info('Steps retrieved in order', {
      deliveryId,
      count: steps.length
    });

    return steps as DeliveryStep[];
  }

  /**
   * Trouver l'étape courante d'une delivery
   * Utilise l'architecture LinkedList pure : cherche le step avec status = 'active'
   */
  async findCurrentStep(deliveryId: string): Promise<DeliveryStep | null> {
    const result = await this.db
      .select()
      .from(deliverySteps)
      .where(
        and(
          eq(deliverySteps.deliveryId, deliveryId),
          eq(deliverySteps.status, 'active')
        )
      )
      .limit(1);

    const currentStep = result[0];
    return (currentStep as DeliveryStep) || null;
  }

  /**
   * Avancer à l'étape suivante
   */
  async advanceToNextStep(deliveryId: string): Promise<DeliveryStep | null> {
    this.logger.info('Advancing to next step', { deliveryId });

    return await this.db.transaction(async (tx) => {
      let currentStep: DeliveryStep | null = null;
      try {
        currentStep = await this.findCurrentStep(deliveryId);

        if (!currentStep) {
          // Pas d'étape courante - prendre la première
          const firstStepResult = await tx
            .select()
            .from(deliverySteps)
            .where(and(
              eq(deliverySteps.deliveryId, deliveryId),
              isNull(deliverySteps.previousStepId)
            ))
            .limit(1);

          const firstStep = firstStepResult[0] as DeliveryStep;
          if (firstStep) {
            const [activatedStep] = await tx
              .update(deliverySteps)
              .set({
                status: 'active',
                startedAt: firstStep.startedAt ?? new Date(),
              })
              .where(eq(deliverySteps.id, firstStep.id))
              .returning();

            await this.syncDeliveryProjection(tx, deliveryId);

            return (activatedStep as DeliveryStep) || firstStep;
          }
          return null;
        }

        // Compléter l'étape courante
        await tx
          .update(deliverySteps)
          .set({
            status: 'completed',
            completedAt: new Date()
          })
          .where(eq(deliverySteps.id, currentStep.id));

        // Passer à l'étape suivante
        if (currentStep.nextStepId) {
          const [nextStep] = await tx
            .update(deliverySteps)
            .set({
              status: 'active',
              startedAt: new Date()
            })
            .where(eq(deliverySteps.id, currentStep.nextStepId))
            .returning();

          await this.syncDeliveryProjection(tx, deliveryId);

          this.logger.info('Advanced to next step', {
            deliveryId,
            nextStepId: nextStep.id
          });

          return nextStep;
        } else {
          // Pas d'étape suivante - vérifier si package vraiment livré
          if (currentStep.recipientType === 'BUYER') {
            // Mettre à jour le statut du package à DELIVERED
            const delivery = await tx
              .select()
              .from(deliveries)
              .where(eq(deliveries.id, deliveryId))
              .limit(1);

            if (delivery[0]) {
              await tx
                .update(packages)
                .set({
                  status: 'DELIVERED',
                  updatedAt: new Date()
                })
                .where(eq(packages.id, delivery[0].packageId));
            }

            this.logger.info('Package delivered - buyer final scan completed', { deliveryId, packageId: delivery[0]?.packageId });
          } else {
            this.logger.warn('Delivery completed but package not delivered - final step not scanned by buyer', {
              deliveryId,
              finalStepRecipientType: currentStep.recipientType
            });
          }

          await this.syncDeliveryProjection(tx, deliveryId);

          this.logger.info('No next step - returning null', {
            deliveryId,
            currentStepRecipientType: currentStep.recipientType
          });
          return null;
        }
      } catch (error) {
        const rawSteps = await tx
          .select({
            id: deliverySteps.id,
            status: deliverySteps.status,
            handlerType: deliverySteps.handlerType,
            handlerId: deliverySteps.handlerId,
            recipientType: deliverySteps.recipientType,
            recipientId: deliverySteps.recipientId,
            relayPointId: deliverySteps.relayPointId,
            previousStepId: deliverySteps.previousStepId,
            nextStepId: deliverySteps.nextStepId,
          })
          .from(deliverySteps)
          .where(eq(deliverySteps.deliveryId, deliveryId));

        this.logger.error(
          'advanceToNextStep failed',
          error instanceof Error ? error : new Error(String(error)),
          {
            deliveryId,
            currentStepId: currentStep?.id ?? null,
            currentStepStatus: currentStep?.status ?? null,
            stepsCount: rawSteps.length,
            steps: rawSteps,
            ...toErrorMeta(error),
          },
        );
        throw error;
      }
    });
  }

  async replaceSteps(deliveryId: string, stepsData: CreateStepData[]): Promise<DeliveryStep[]> {
    this.logger.info('Replacing delivery steps', { deliveryId, stepsCount: stepsData.length });

    return await this.db.transaction(async (tx) => {
      await tx.delete(deliverySteps).where(eq(deliverySteps.deliveryId, deliveryId));

      const createdSteps: DeliveryStep[] = [];

      for (let index = 0; index < stepsData.length; index++) {
        const stepData = stepsData[index];
        const previousStep = createdSteps[index - 1];

        const createdStepResult = await tx
          .insert(deliverySteps)
          .values({
            deliveryId,
            handlerType: stepData.handlerType,
            handlerId: stepData.handlerId,
            recipientType: stepData.recipientType,
            recipientId: stepData.recipientId,
            isMandatory: stepData.isMandatory ?? false,
            description: stepData.description,
            relayPointId: stepData.relayPointId,
            customLocation: stepData.customLocation,
            priceFcfa: stepData.priceFcfa ?? 0,
            paidBy: stepData.paidBy ?? 'FREE',
            pricingRefs: stepData.pricingRefs ?? [],
            previousStepId: previousStep?.id ?? null,
            nextStepId: null,
            status: 'pending',
          })
          .returning();

        const createdStep = Array.isArray(createdStepResult)
          ? createdStepResult[0]
          : (createdStepResult.rows?.[0] as DeliveryStep | undefined);

        if (!createdStep) {
          throw new NotFoundException('Failed to create delivery step');
        }

        if (previousStep) {
          await tx
            .update(deliverySteps)
            .set({ nextStepId: createdStep.id })
            .where(eq(deliverySteps.id, previousStep.id));
        }

        createdSteps.push(createdStep as DeliveryStep);
      }

      await this.syncDeliveryProjection(tx, deliveryId);

      return createdSteps;
    });
  }

  async resolveRelayPointTransportStep(
    input: {
      deliveryId: string;
      stepId: string;
      transporterId: string;
      transporterName: string;
    },
  ): Promise<{ pickupStep: DeliveryStep; depositStep: DeliveryStep }> {
    this.logger.info('Resolving relay-to-relay transport step', input);

    return await this.db.transaction(async (tx) => {
      const [step] = await tx
        .select()
        .from(deliverySteps)
        .where(
          and(
            eq(deliverySteps.id, input.stepId),
            eq(deliverySteps.deliveryId, input.deliveryId),
            eq(deliverySteps.handlerType, 'RELAY_POINT'),
            eq(deliverySteps.recipientType, 'RELAY_POINT'),
          ),
        )
        .limit(1);

      if (!step) {
        throw new BadRequestException('Transport relay-to-relay introuvable ou déjà assigné');
      }

      if (!['pending', 'active'].includes(step.status)) {
        throw new BadRequestException('Seuls les transports en attente ou actifs peuvent être assignés');
      }

      const nextStepId = step.nextStepId;

      const [pickupStep] = await tx
        .update(deliverySteps)
        .set({
          recipientType: 'TRANSPORTER',
          recipientId: input.transporterId,
          description: `Remise au transporteur ${input.transporterName}${step.description ? ` - ${step.description}` : ''}`,
        })
        .where(
          and(
            eq(deliverySteps.id, input.stepId),
            eq(deliverySteps.deliveryId, input.deliveryId),
            eq(deliverySteps.handlerType, 'RELAY_POINT'),
            eq(deliverySteps.recipientType, 'RELAY_POINT'),
          ),
        )
        .returning();

      if (!pickupStep) {
        throw new BadRequestException('Ce transport vient deja d etre pris en charge');
      }

      const depositStepResult = await tx
        .insert(deliverySteps)
        .values({
          deliveryId: input.deliveryId,
          previousStepId: pickupStep.id,
          nextStepId,
          handlerType: 'TRANSPORTER',
          handlerId: input.transporterId,
          recipientType: 'RELAY_POINT',
          recipientId: step.recipientId,
          relayPointId: step.recipientId,
          isMandatory: true,
          description: `Depot au point relais - ${input.transporterName}`,
          priceFcfa: 0,
          paidBy: 'FREE',
          pricingRefs: [],
          status: 'pending',
        })
        .returning();
      const depositStep = Array.isArray(depositStepResult)
        ? depositStepResult[0]
        : depositStepResult.rows?.[0];

      if (!depositStep) {
        throw new BadRequestException('Impossible de creer l etape de depot transporteur');
      }

      await tx
        .update(deliverySteps)
        .set({ nextStepId: depositStep.id })
        .where(eq(deliverySteps.id, pickupStep.id));

      if (nextStepId) {
        await tx
          .update(deliverySteps)
          .set({ previousStepId: depositStep.id })
          .where(eq(deliverySteps.id, nextStepId));
      }

      await this.syncDeliveryProjection(tx, input.deliveryId);

      return {
        pickupStep: pickupStep as DeliveryStep,
        depositStep: depositStep as DeliveryStep,
      };
    });
  }

  /**
   * Valider l'intégrité de la chaîne LinkedList
   */
  async validateChainIntegrity(deliveryId: string): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      const steps = await this.getStepsInOrder(deliveryId);

      // Vérifier liens bidirectionnels
      for (let i = 0; i < steps.length; i++) {
        const current = steps[i];
        const previous = i > 0 ? steps[i - 1] : null;
        const next = i < steps.length - 1 ? steps[i + 1] : null;

        if (previous && current.previousStepId !== previous.id) {
          errors.push(`Lien previous incorrect pour étape ${current.id}`);
        }

        if (next && current.nextStepId !== next.id) {
          errors.push(`Lien next incorrect pour étape ${current.id}`);
        }
      }

      // Vérifier pas de cycles (au-delà de la longueur normale)
      if (steps.length > 50) {
        errors.push('Chaîne suspicieusement longue - possible cycle');
      }

    } catch (error) {
      errors.push(`Erreur lors de la validation: ${error.message}`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Trouver une étape par ID
   */
  async findStepById(id: string): Promise<DeliveryStep | null> {
    const [step] = await this.db
      .select()
      .from(deliverySteps)
      .where(eq(deliverySteps.id, id))
      .limit(1);

    return (step as DeliveryStep) || null;
  }

  /**
   * Mettre à jour une étape
   */
  async updateStep(id: string, updateData: Partial<DeliveryStep>): Promise<DeliveryStep | null> {
    // Récupérer l'étape existante pour validation
    const existingStep = await this.findStepById(id);
    if (!existingStep) {
      throw new NotFoundException('Étape non trouvée');
    }

    // Appliquer les règles de modification
    if (!this.canModifyStep(existingStep)) {
      throw new BadRequestException("Impossible de modifier une étape terminée (COMPLETED/FAILED/SKIPPED)");
    }

    return await this.db.transaction(async (tx) => {
      const [updatedStep] = await tx
        .update(deliverySteps)
        .set(updateData)
        .where(eq(deliverySteps.id, id))
        .returning();

      if (updatedStep) {
        await this.syncDeliveryProjection(tx, existingStep.deliveryId);
        this.logger.info('Delivery step updated', { stepId: id });
      }

      return (updatedStep as DeliveryStep) || null;
    });
  }

  /**
   * Validation d'immutabilité pour insertion dans LinkedList
   * Empêche l'insertion dans des zones "figées" du workflow
   */
  async validateInsertionPoint(deliveryId: string, insertAfterStepId: string | null): Promise<void> {
    this.logger.info('Validating insertion point immutability', {
      deliveryId,
      insertAfterStepId
    });

    // Vérifier d'abord si la livraison est terminée
    if (await this.isDeliveryCompleted(deliveryId)) {
      throw new BadRequestException(["Aucune modification possible : livraison terminée (colis remis à l'acheteur)"]);
    }

    if (!insertAfterStepId) {
      // Insertion au début ou à la fin - toujours autorisée si livraison pas terminée
      return;
    }

    const steps = await this.getStepsInOrder(deliveryId);

    // Debug logging pour comprendre pourquoi l'étape n'est pas trouvée
    this.logger.info('DEBUG: Steps retrieved for insertion validation', {
      deliveryId,
      insertAfterStepId,
      stepsFound: steps.map(s => ({ id: s.id, status: s.status })),
      totalSteps: steps.length
    });

    const insertIndex = steps.findIndex(s => s.id === insertAfterStepId);

    if (insertIndex === -1) {
      this.logger.error(`Step not found in delivery steps. DeliveryId: ${deliveryId}, InsertAfterStepId: ${insertAfterStepId}, AvailableStepIds: [${steps.map(s => s.id).join(', ')}]`);
      throw new BadRequestException([`Étape de référence ${insertAfterStepId} non trouvée`]);
    }

    const previousStep = steps[insertIndex];
    const nextStep = steps[insertIndex + 1];

    // Appliquer les nouvelles règles d'insertion
    if (nextStep && !this.canInsertBeforeStep(nextStep)) {
      throw new BadRequestException(["Impossible d'insérer avant une étape terminée (COMPLETED/FAILED/SKIPPED)"]);
    }

    if (!this.canInsertAfterStep(previousStep, steps, insertIndex)) {
      throw new BadRequestException(["Impossible d'insérer car la chaîne contient des étapes terminées après ce point"]);
    }

    this.logger.info('Insertion point validated - zone modifiable', {
      deliveryId,
      insertAfterStepId
    });
  }

  /**
   * Détermine si on peut insérer AVANT une étape selon les nouvelles règles métier
   * Nouvelles règles d'insertion :
   * 1. ❌ Insertion AVANT états finaux (FAILED/SKIPPED/COMPLETED)
   * 2. ✅ Insertion APRÈS états finaux SI pas d'états finaux après dans la chaîne
   */
  private canInsertBeforeStep(step: DeliveryStep): boolean {
    // Interdit d'insérer avant les états finaux
    return !['failed', 'skipped', 'completed'].includes(step.status);
  }

  /**
   * Détermine si on peut insérer APRÈS une étape selon les nouvelles règles métier
   */
  private canInsertAfterStep(step: DeliveryStep, allSteps: DeliveryStep[], index: number): boolean {
    // Si l'étape n'est pas dans un état final, insertion toujours autorisée
    if (!['failed', 'skipped', 'completed'].includes(step.status)) {
      return true;
    }

    // Si l'étape est dans un état final, vérifier qu'il n'y a pas d'états finaux après
    for (let i = index + 1; i < allSteps.length; i++) {
      if (['failed', 'skipped', 'completed'].includes(allSteps[i].status)) {
        return false; // États finaux trouvés après, insertion interdite
      }
    }

    return true; // Pas d'états finaux après, insertion autorisée
  }


  /**
   * Vérifier si la livraison est terminée (acheteur a reçu le colis)
   */
  private async isDeliveryCompleted(deliveryId: string): Promise<boolean> {
    const steps = await this.getStepsInOrder(deliveryId);

    // Chercher une étape où l'acheteur (BUYER) a reçu le colis (COMPLETED)
    return steps.some(step =>
      step.recipientType === 'BUYER' && step.status === 'completed'
    );
  }

  /**
   * Vérifier si une étape peut être modifiée
   */
  canModifyStep(step: DeliveryStep): boolean {
    // Seules les étapes PENDING et ACTIVE peuvent être modifiées
    return step.status === 'pending' || step.status === 'active';
  }

  private async getOrderedStepsInTransaction(tx: any, deliveryId: string) {
    const result = await tx.execute(sql`
      WITH RECURSIVE step_chain AS (
        SELECT *, 1 as position
        FROM delivery_steps
        WHERE delivery_id = ${deliveryId} AND previous_step_id IS NULL

        UNION ALL

        SELECT ds.*, sc.position + 1
        FROM delivery_steps ds
        JOIN step_chain sc ON ds.previous_step_id = sc.id
      )
      SELECT
        id as "stepId",
        position,
        handler_type as "handlerType",
        handler_id as "handlerId",
        recipient_type as "recipientType",
        recipient_id as "recipientId",
        description,
        status,
        is_mandatory as "isMandatory",
        started_at as "startedAt",
        completed_at as "completedAt",
        relay_point_id as "relayPointId",
        custom_location as "customLocation"
      FROM step_chain
      ORDER BY position
    `);

    return Array.isArray(result) ? result : (result?.rows || []);
  }

  private normalizeTimestamp(value: unknown): Date | null {
    if (!value) {
      return null;
    }

    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value;
    }

    if (typeof value === 'string' || typeof value === 'number') {
      const parsed = new Date(value);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    return null;
  }

  private async syncDeliveryProjection(tx: any, deliveryId: string): Promise<void> {
    const [delivery] = await tx
      .select()
      .from(deliveries)
      .where(eq(deliveries.id, deliveryId))
      .limit(1);

    if (!delivery) {
      throw new NotFoundException(`Delivery ${deliveryId} not found`);
    }

    const steps = await this.getOrderedStepsInTransaction(tx, deliveryId);
    const status = resolveDeliveryStatusFromSteps(steps as any);
    const startedCandidates = steps
      .flatMap((step: any) => [
        this.normalizeTimestamp(step.startedAt),
        this.normalizeTimestamp(step.completedAt),
      ])
      .filter((value): value is Date => value instanceof Date);
    const completedCandidates = steps
      .map((step: any) => this.normalizeTimestamp(step.completedAt))
      .filter((value): value is Date => value instanceof Date);
    const currentStartedAt = this.normalizeTimestamp(delivery.startedAt);
    const currentCompletedAt = this.normalizeTimestamp(delivery.completedAt);

    const startedAt =
      status === DeliveryStatus.PENDING
        ? null
        : startedCandidates[0] ?? currentStartedAt ?? null;
    const completedAt =
      status === DeliveryStatus.COMPLETED ||
      status === DeliveryStatus.FAILED ||
      status === DeliveryStatus.CANCELLED
        ? completedCandidates[completedCandidates.length - 1] ?? currentCompletedAt ?? null
        : null;

    await tx
      .update(deliveries)
      .set({
        status,
        startedAt,
        completedAt,
        updatedAt: new Date(),
      })
      .where(eq(deliveries.id, deliveryId));
  }
}
