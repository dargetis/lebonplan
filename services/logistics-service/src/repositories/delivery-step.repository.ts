import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { deliverySteps, DeliveryStep, NewDeliveryStep } from '../database/schema';

// Interface pour le tracking history
export interface StepHistoryItem {
  stepId: string;
  position: number;
  handlerType: string;
  handlerId: string;
  recipientType: string;
  recipientId: string;
  description?: string;
  status: string;
  isMandatory: boolean;
  startedAt?: Date;
  completedAt?: Date;
  relayPointId?: string;
  customLocation?: string;
}
import { LoggerService } from '@lebonplan/shared-logging';

@Injectable()
export class DeliveryStepRepositoryService {
  constructor(
    @Inject(DrizzleAsyncProvider) private db: NodePgDatabase<any>,
    private readonly logger: LoggerService
  ) {}

  /**
   * Créer une nouvelle étape
   */
  async create(stepData: NewDeliveryStep): Promise<DeliveryStep> {
    const result = await this.db
      .insert(deliverySteps)
      .values(stepData)
      .returning();

    const step = result[0];
    this.logger.info('Delivery step created', { stepId: step.id });
    return step;
  }

  /**
   * Trouver une étape par ID
   */
  async findById(id: string): Promise<DeliveryStep | null> {
    const [step] = await this.db
      .select()
      .from(deliverySteps)
      .where(eq(deliverySteps.id, id))
      .limit(1);

    return step || null;
  }

  /**
   * Trouver toutes les étapes d'une delivery
   */
  async findByDeliveryId(deliveryId: string): Promise<DeliveryStep[]> {
    return await this.db
      .select()
      .from(deliverySteps)
      .where(eq(deliverySteps.deliveryId, deliveryId));
  }

  /**
   * Trouver la première étape d'une delivery
   */
  async findFirstStep(deliveryId: string): Promise<DeliveryStep | null> {
    const [step] = await this.db
      .select()
      .from(deliverySteps)
      .where(and(
        eq(deliverySteps.deliveryId, deliveryId),
        isNull(deliverySteps.previousStepId)
      ))
      .limit(1);

    return step || null;
  }

  /**
   * Trouver la dernière étape d'une delivery
   */
  async findLastStep(deliveryId: string): Promise<DeliveryStep | null> {
    const [step] = await this.db
      .select()
      .from(deliverySteps)
      .where(and(
        eq(deliverySteps.deliveryId, deliveryId),
        isNull(deliverySteps.nextStepId)
      ))
      .limit(1);

    return step || null;
  }

  /**
   * Mettre à jour une étape
   */
  async update(id: string, updateData: Partial<DeliveryStep>): Promise<DeliveryStep | null> {
    const [updatedStep] = await this.db
      .update(deliverySteps)
      .set(updateData)
      .where(eq(deliverySteps.id, id))
      .returning();

    if (updatedStep) {
      this.logger.info('Delivery step updated', { stepId: id });
    }

    return updatedStep || null;
  }

  /**
   * Supprimer une étape
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await this.db
        .delete(deliverySteps)
        .where(eq(deliverySteps.id, id))
        .returning({ id: deliverySteps.id });

      const deleted = result.length > 0;
      if (deleted) {
        this.logger.info('Delivery step deleted', { stepId: id });
      }

      return deleted;
    } catch (error: any) {
      this.logger.error('Failed to delete delivery step', error, { stepId: id });
      return false;
    }
  }

  /**
   * Récupérer l'historique complet via CTE récursive pour le tracking
   */
  async getStepHistoryForTracking(deliveryId: string): Promise<StepHistoryItem[]> {
    this.logger.info('Getting step history via CTE recursive', { deliveryId });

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

    const rows = Array.isArray(result) ? result : [];
    
    this.logger.info('Step history retrieved', { 
      deliveryId, 
      stepCount: rows.length 
    });

    return rows.map(row => ({
      stepId: row.stepId as string,
      position: row.position as number,
      handlerType: row.handlerType as string,
      handlerId: row.handlerId as string,
      recipientType: row.recipientType as string,
      recipientId: row.recipientId as string,
      description: row.description as string,
      status: row.status as string,
      isMandatory: row.isMandatory as boolean,
      startedAt: row.startedAt as Date,
      completedAt: row.completedAt as Date,
      relayPointId: row.relayPointId as string,
      customLocation: row.customLocation as string
    }));
  }

  /**
   * Trouver les étapes par handler
   */
  async findByHandler(handlerType: string, handlerId: string): Promise<DeliveryStep[]> {
    return await this.db
      .select()
      .from(deliverySteps)
      .where(and(
        eq(deliverySteps.handlerType, handlerType as any),
        eq(deliverySteps.handlerId, handlerId)
      ));
  }

  /**
   * Trouver les étapes en attente pour un acteur
   */
  async findPendingForActor(actorType: string, actorId: string): Promise<DeliveryStep[]> {
    return await this.db
      .select()
      .from(deliverySteps)
      .where(and(
        eq(deliverySteps.recipientType, actorType as any),
        eq(deliverySteps.recipientId, actorId),
        eq(deliverySteps.status, 'pending')
      ));
  }

  /**
   * Compter les étapes par statut pour une delivery
   */
  async countByStatus(deliveryId: string): Promise<Record<string, number>> {
    const result = await this.db
      .select({
        status: deliverySteps.status,
        count: sql<number>`count(*)`
      })
      .from(deliverySteps)
      .where(eq(deliverySteps.deliveryId, deliveryId))
      .groupBy(deliverySteps.status);

    return result.reduce((acc, row) => {
      acc[row.status] = Number(row.count);
      return acc;
    }, {} as Record<string, number>);
  }
}