import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc, or, and, sql, count, inArray, asc, type SQL } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { deliveries, NewDelivery, Delivery, deliverySteps, packages } from '../database/schema';

@Injectable()
export class DeliveryRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) { }

  async create(deliveryData: NewDelivery): Promise<Delivery> {
    const [newDelivery] = await this.db
      .insert(deliveries)
      .values(deliveryData)
      .returning();
    return newDelivery;
  }

  async findById(id: string): Promise<Delivery | null> {
    const [delivery] = await this.db
      .select()
      .from(deliveries)
      .where(eq(deliveries.id, id))
      .limit(1);
    return delivery || null;
  }

  async findByPackageId(packageId: string): Promise<Delivery | null> {
    const [delivery] = await this.db
      .select()
      .from(deliveries)
      .where(eq(deliveries.packageId, packageId))
      .limit(1);
    return delivery || null;
  }

  async findByOrderId(orderId: string): Promise<Delivery[]> {
    return await this.db
      .select({
        id: deliveries.id,
        packageId: deliveries.packageId,
        status: deliveries.status,
        createdAt: deliveries.createdAt,
        startedAt: deliveries.startedAt,
        estimatedEnd: deliveries.estimatedEnd,
        completedAt: deliveries.completedAt,
        updatedAt: deliveries.updatedAt
      })
      .from(deliveries)
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .where(eq(packages.orderId, orderId))
      .orderBy(desc(deliveries.createdAt));
  }

  // Deprecated: Use step-based queries instead
  // async findByTransporterId(transporterId: string): Promise<Delivery[]> {
  //   return await this.db
  //     .select()
  //     .from(deliveries)
  //     .where(eq(deliveries.transporterId, transporterId))
  //     .orderBy(desc(deliveries.createdAt));
  // }

  // Deprecated: Use step-based delivery management instead
  // async startDelivery(id: string, transporterId: string): Promise<Delivery | null> {
  //   const [updated] = await this.db
  //     .update(deliveries)
  //     .set({
  //       transporterId,
  //       status: 'in_progress',
  //       startedAt: new Date(),
  //       updatedAt: new Date()
  //     })
  //     .where(eq(deliveries.id, id))
  //     .returning();
  //   return updated || null;
  // }

  async updateEstimatedEnd(id: string, estimatedEnd: Date): Promise<Delivery | null> {
    const [updated] = await this.db
      .update(deliveries)
      .set({
        estimatedEnd,
        updatedAt: new Date()
      })
      .where(eq(deliveries.id, id))
      .returning();
    return updated || null;
  }

  async findActiveDeliveries(): Promise<Delivery[]> {
    return await this.db
      .select()
      .from(deliveries)
      .where(eq(deliveries.status, 'in_progress'))
      .orderBy(deliveries.estimatedEnd);
  }

  async findPendingDeliveries(): Promise<Delivery[]> {
    return await this.db
      .select()
      .from(deliveries)
      .where(eq(deliveries.status, 'pending'))
      .orderBy(deliveries.createdAt);
  }

  /**
   * Find all deliveries with pagination (for admin)
   * @param limit Number of deliveries to return
   * @param offset Number of deliveries to skip
   * @param status Optional status filter
   */
  async findAll(
    limit: number = 10,
    offset: number = 0,
    status?: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
  ): Promise<Delivery[]> {
    let query = this.db
      .select()
      .from(deliveries);

    if (status) {
      query = query.where(eq(deliveries.status, status)) as any;
    }

    const rows = await query
      .orderBy(desc(deliveries.createdAt))
      .limit(limit)
      .offset(offset);

    return rows.map((row: any) => row.deliveries ?? row);
  }

  /**
   * Count all deliveries (for admin pagination)
   * @param status Optional status filter
   */
  async count(status?: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'): Promise<number> {
    let query = this.db
      .select({ count: count() })
      .from(deliveries);

    if (status) {
      query = query.where(eq(deliveries.status, status)) as any;
    }

    const [result] = await query;
    return result?.count || 0;
  }

  async findStepsByActorUserId(deliveryId: string, userId: string): Promise<any[]> {
    // Nouvelle logique: selon handlerType/recipientType, handlerId/recipientId peut contenir:
    // - SELLER/BUYER: directement l'user ID
    // - TRANSPORTER: transporter.id (il faut joindre avec transporters.representantId)
    // - RELAY_POINT: relay_point.id (il faut joindre avec relay_points.representantId)

    // Pour simplifier, on fait 3 requêtes séparées et on combine les résultats
    const directUserSteps = await this.db
      .select()
      .from(deliverySteps)
      .where(
        and(
          eq(deliverySteps.deliveryId, deliveryId),
          or(
            // Direct user ID pour SELLER/BUYER
            and(
              or(
                eq(deliverySteps.handlerType, 'SELLER'),
                eq(deliverySteps.handlerType, 'BUYER')
              ),
              eq(deliverySteps.handlerId, userId)
            ),
            and(
              or(
                eq(deliverySteps.recipientType, 'SELLER'),
                eq(deliverySteps.recipientType, 'BUYER')
              ),
              eq(deliverySteps.recipientId, userId)
            )
          )
        )
      );

    // JOIN avec transporters pour les steps TRANSPORTER
    const { transporters } = schema;
    const transporterSteps = await this.db
      .select({
        id: deliverySteps.id,
        deliveryId: deliverySteps.deliveryId,
        handlerType: deliverySteps.handlerType,
        handlerId: deliverySteps.handlerId,
        recipientType: deliverySteps.recipientType,
        recipientId: deliverySteps.recipientId,
        status: deliverySteps.status
      })
      .from(deliverySteps)
      .innerJoin(transporters,
        or(
          and(
            eq(deliverySteps.handlerType, 'TRANSPORTER'),
            eq(sql`${deliverySteps.handlerId}::uuid`, transporters.id),
            eq(transporters.representantId, userId)
          ),
          and(
            eq(deliverySteps.recipientType, 'TRANSPORTER'),
            eq(sql`${deliverySteps.recipientId}::uuid`, transporters.id),
            eq(transporters.representantId, userId)
          )
        )
      )
      .where(eq(deliverySteps.deliveryId, deliveryId));

    // JOIN avec relay_points pour les steps RELAY_POINT
    const { relayPoints } = schema;
    const relayPointSteps = await this.db
      .select({
        id: deliverySteps.id,
        deliveryId: deliverySteps.deliveryId,
        handlerType: deliverySteps.handlerType,
        handlerId: deliverySteps.handlerId,
        recipientType: deliverySteps.recipientType,
        recipientId: deliverySteps.recipientId,
        status: deliverySteps.status
      })
      .from(deliverySteps)
      .innerJoin(relayPoints,
        or(
          and(
            eq(deliverySteps.handlerType, 'RELAY_POINT'),
            eq(sql`${deliverySteps.handlerId}::uuid`, relayPoints.id),
            eq(relayPoints.representantId, userId)
          ),
          and(
            eq(deliverySteps.recipientType, 'RELAY_POINT'),
            eq(sql`${deliverySteps.recipientId}::uuid`, relayPoints.id),
            eq(relayPoints.representantId, userId)
          )
        )
      )
      .where(eq(deliverySteps.deliveryId, deliveryId));

    // Combiner tous les résultats
    return [...directUserSteps, ...transporterSteps, ...relayPointSteps];
  }

  /**
   * Find delivery steps by transporter IDs
   * Used for /my-deliveries page (Transporter role)
   * @param transporterIds Array of transporter IDs
   * @param statusFilter 'current' (pending/active), 'history' (completed/failed/skipped), or 'all'
   */
  async findStepsByTransporterIds(
    transporterIds: string[],
    statusFilter?: 'current' | 'history' | 'all'
  ): Promise<any[]> {
    if (transporterIds.length === 0) {
      return [];
    }

    return this.db
      .select({
        stepId: deliverySteps.id,
        stepStatus: deliverySteps.status,
        stepDescription: deliverySteps.description,
        stepStartedAt: deliverySteps.startedAt,
        stepCompletedAt: deliverySteps.completedAt,
        stepHandlerType: deliverySteps.handlerType,
        stepHandlerId: deliverySteps.handlerId,
        stepRecipientType: deliverySteps.recipientType,
        stepRecipientId: deliverySteps.recipientId,
        stepRelayPointId: deliverySteps.relayPointId,
        deliveryId: deliveries.id,
        deliveryStatus: deliveries.status,
        deliveryEstimatedEnd: deliveries.estimatedEnd,
        packageId: packages.id,
        packageCode: packages.code,
        packageWeightGrams: packages.weightGrams,
        packageHeightCm: packages.heightCm,
        packageWidthCm: packages.widthCm,
        packageStatus: packages.status,
        packageSellerId: packages.sellerId,
        packageBuyerId: packages.buyerId,
      })
      .from(deliverySteps)
      .innerJoin(deliveries, eq(deliverySteps.deliveryId, deliveries.id))
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .where(
        and(
          this.buildTransporterScopeCondition(transporterIds),
          this.buildStepStatusCondition(statusFilter),
        ),
      )
      .orderBy(desc(deliverySteps.createdAt));
  }

  async findRelevantDeliveriesByTransporterIds(
    transporterIds: string[],
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    if (transporterIds.length === 0) {
      return [];
    }

    return this.db
      .select({
        deliveryId: deliveries.id,
        deliveryStatus: deliveries.status,
        deliveryCreatedAt: deliveries.createdAt,
        deliveryStartedAt: deliveries.startedAt,
        deliveryEstimatedEnd: deliveries.estimatedEnd,
        deliveryCompletedAt: deliveries.completedAt,
        packageId: packages.id,
        packageCode: packages.code,
        packageDescription: packages.description,
        packageWeightGrams: packages.weightGrams,
        packageHeightCm: packages.heightCm,
        packageWidthCm: packages.widthCm,
        packageStatus: packages.status,
        packageSellerId: packages.sellerId,
        packageBuyerId: packages.buyerId,
        packageInitialRelayPointId: packages.initialRelayPointId,
        packageFinalRelayPointId: packages.finalRelayPointId,
        matchedStepId: deliverySteps.id,
        matchedStepStatus: deliverySteps.status,
        matchedStepDescription: deliverySteps.description,
        matchedStepStartedAt: deliverySteps.startedAt,
        matchedStepCompletedAt: deliverySteps.completedAt,
        matchedStepHandlerType: deliverySteps.handlerType,
        matchedStepHandlerId: deliverySteps.handlerId,
        matchedStepRecipientType: deliverySteps.recipientType,
        matchedStepRecipientId: deliverySteps.recipientId,
        matchedStepRelayPointId: deliverySteps.relayPointId,
      })
      .from(deliverySteps)
      .innerJoin(deliveries, eq(deliverySteps.deliveryId, deliveries.id))
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .where(
        and(
          this.buildTransporterScopeCondition(transporterIds),
          this.buildStepStatusCondition(statusFilter),
        ),
      )
      .orderBy(desc(deliveries.createdAt), desc(deliverySteps.createdAt));
  }

  async findRelevantDeliveriesByRelayPointIds(
    relayPointIds: string[],
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    if (relayPointIds.length === 0) {
      return [];
    }

    return this.db
      .select({
        deliveryId: deliveries.id,
        deliveryStatus: deliveries.status,
        deliveryCreatedAt: deliveries.createdAt,
        deliveryStartedAt: deliveries.startedAt,
        deliveryEstimatedEnd: deliveries.estimatedEnd,
        deliveryCompletedAt: deliveries.completedAt,
        packageId: packages.id,
        packageCode: packages.code,
        packageDescription: packages.description,
        packageWeightGrams: packages.weightGrams,
        packageHeightCm: packages.heightCm,
        packageWidthCm: packages.widthCm,
        packageStatus: packages.status,
        packageSellerId: packages.sellerId,
        packageBuyerId: packages.buyerId,
        packageInitialRelayPointId: packages.initialRelayPointId,
        packageFinalRelayPointId: packages.finalRelayPointId,
        matchedStepId: deliverySteps.id,
        matchedStepStatus: deliverySteps.status,
        matchedStepDescription: deliverySteps.description,
        matchedStepStartedAt: deliverySteps.startedAt,
        matchedStepCompletedAt: deliverySteps.completedAt,
        matchedStepHandlerType: deliverySteps.handlerType,
        matchedStepHandlerId: deliverySteps.handlerId,
        matchedStepRecipientType: deliverySteps.recipientType,
        matchedStepRecipientId: deliverySteps.recipientId,
        matchedStepRelayPointId: deliverySteps.relayPointId,
      })
      .from(deliverySteps)
      .innerJoin(deliveries, eq(deliverySteps.deliveryId, deliveries.id))
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .where(
        and(
          this.buildRelayPointScopeCondition(relayPointIds),
          this.buildStepStatusCondition(statusFilter),
        ),
      )
      .orderBy(desc(deliveries.createdAt), desc(deliverySteps.createdAt));
  }

  async findRelevantDeliveriesByAgencyScope(
    transporterIds: string[],
    relayPointIds: string[],
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    const actorConditions: SQL<unknown>[] = [];

    if (transporterIds.length > 0) {
      const transporterCondition = this.buildTransporterScopeCondition(transporterIds);
      if (transporterCondition) {
        actorConditions.push(transporterCondition);
      }
    }

    if (relayPointIds.length > 0) {
      const relayPointCondition = this.buildRelayPointScopeCondition(relayPointIds);
      if (relayPointCondition) {
        actorConditions.push(relayPointCondition);
      }
    }

    if (actorConditions.length === 0) {
      return [];
    }

    return this.db
      .select({
        deliveryId: deliveries.id,
        deliveryStatus: deliveries.status,
        deliveryCreatedAt: deliveries.createdAt,
        deliveryStartedAt: deliveries.startedAt,
        deliveryEstimatedEnd: deliveries.estimatedEnd,
        deliveryCompletedAt: deliveries.completedAt,
        packageId: packages.id,
        packageCode: packages.code,
        packageDescription: packages.description,
        packageWeightGrams: packages.weightGrams,
        packageHeightCm: packages.heightCm,
        packageWidthCm: packages.widthCm,
        packageStatus: packages.status,
        packageSellerId: packages.sellerId,
        packageBuyerId: packages.buyerId,
        packageInitialRelayPointId: packages.initialRelayPointId,
        packageFinalRelayPointId: packages.finalRelayPointId,
        matchedStepId: deliverySteps.id,
        matchedStepStatus: deliverySteps.status,
        matchedStepDescription: deliverySteps.description,
        matchedStepStartedAt: deliverySteps.startedAt,
        matchedStepCompletedAt: deliverySteps.completedAt,
        matchedStepHandlerType: deliverySteps.handlerType,
        matchedStepHandlerId: deliverySteps.handlerId,
        matchedStepRecipientType: deliverySteps.recipientType,
        matchedStepRecipientId: deliverySteps.recipientId,
        matchedStepRelayPointId: deliverySteps.relayPointId,
      })
      .from(deliverySteps)
      .innerJoin(deliveries, eq(deliverySteps.deliveryId, deliveries.id))
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .where(
        and(
          or(...actorConditions),
          this.buildStepStatusCondition(statusFilter),
        ),
      )
      .orderBy(desc(deliveries.createdAt), desc(deliverySteps.createdAt));
  }

  async findStepsByDeliveryIds(deliveryIds: string[]): Promise<any[]> {
    if (deliveryIds.length === 0) {
      return [];
    }

    return this.db
      .select({
        deliveryId: deliveries.id,
        deliveryStatus: deliveries.status,
        stepId: deliverySteps.id,
        previousStepId: deliverySteps.previousStepId,
        nextStepId: deliverySteps.nextStepId,
        stepStatus: deliverySteps.status,
        stepDescription: deliverySteps.description,
        stepStartedAt: deliverySteps.startedAt,
        stepCompletedAt: deliverySteps.completedAt,
        stepCreatedAt: deliverySteps.createdAt,
        stepHandlerType: deliverySteps.handlerType,
        stepHandlerId: deliverySteps.handlerId,
        stepRecipientType: deliverySteps.recipientType,
        stepRecipientId: deliverySteps.recipientId,
        stepRelayPointId: deliverySteps.relayPointId,
        stepCustomLocation: deliverySteps.customLocation,
        stepIsMandatory: deliverySteps.isMandatory,
      })
      .from(deliverySteps)
      .innerJoin(deliveries, eq(deliverySteps.deliveryId, deliveries.id))
      .where(inArray(deliveries.id, deliveryIds))
      .orderBy(desc(deliveries.createdAt), asc(deliverySteps.createdAt));
  }

  async findUnresolvedRelayTransportSteps(
    statusFilter?: 'current' | 'history' | 'all',
  ): Promise<any[]> {
    return this.db
      .select({
        deliveryId: deliveries.id,
        deliveryStatus: deliveries.status,
        deliveryCreatedAt: deliveries.createdAt,
        deliveryStartedAt: deliveries.startedAt,
        deliveryEstimatedEnd: deliveries.estimatedEnd,
        deliveryCompletedAt: deliveries.completedAt,
        packageId: packages.id,
        packageCode: packages.code,
        packageDescription: packages.description,
        packageWeightGrams: packages.weightGrams,
        packageHeightCm: packages.heightCm,
        packageWidthCm: packages.widthCm,
        packageStatus: packages.status,
        packageSellerId: packages.sellerId,
        packageBuyerId: packages.buyerId,
        packageInitialRelayPointId: packages.initialRelayPointId,
        packageFinalRelayPointId: packages.finalRelayPointId,
        stepId: deliverySteps.id,
        previousStepId: deliverySteps.previousStepId,
        nextStepId: deliverySteps.nextStepId,
        stepStatus: deliverySteps.status,
        stepDescription: deliverySteps.description,
        stepStartedAt: deliverySteps.startedAt,
        stepCompletedAt: deliverySteps.completedAt,
        stepCreatedAt: deliverySteps.createdAt,
        stepHandlerType: deliverySteps.handlerType,
        stepHandlerId: deliverySteps.handlerId,
        stepRecipientType: deliverySteps.recipientType,
        stepRecipientId: deliverySteps.recipientId,
        stepRelayPointId: deliverySteps.relayPointId,
        stepCustomLocation: deliverySteps.customLocation,
        stepIsMandatory: deliverySteps.isMandatory,
        stepPriceFcfa: deliverySteps.priceFcfa,
        stepPaidBy: deliverySteps.paidBy,
        stepPricingRefs: deliverySteps.pricingRefs,
      })
      .from(deliverySteps)
      .innerJoin(deliveries, eq(deliverySteps.deliveryId, deliveries.id))
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .where(
        and(
          eq(deliverySteps.handlerType, 'RELAY_POINT'),
          eq(deliverySteps.recipientType, 'RELAY_POINT'),
          this.buildStepStatusCondition(statusFilter),
        ),
      )
      .orderBy(desc(deliveries.createdAt), asc(deliverySteps.createdAt));
  }

  private buildStepStatusCondition(statusFilter?: 'current' | 'history' | 'all') {
    if (statusFilter === 'current') {
      return or(eq(deliverySteps.status, 'pending'), eq(deliverySteps.status, 'active'));
    }

    if (statusFilter === 'history') {
      return or(
        eq(deliverySteps.status, 'completed'),
        eq(deliverySteps.status, 'failed'),
        eq(deliverySteps.status, 'skipped'),
      );
    }

    return sql`1=1`;
  }

  private buildTransporterScopeCondition(transporterIds: string[]) {
    return or(
      and(
        eq(deliverySteps.handlerType, 'TRANSPORTER'),
        inArray(deliverySteps.handlerId, transporterIds),
      ),
      and(
        eq(deliverySteps.recipientType, 'TRANSPORTER'),
        inArray(deliverySteps.recipientId, transporterIds),
      ),
    );
  }

  private buildRelayPointScopeCondition(relayPointIds: string[]) {
    return or(
      inArray(deliverySteps.relayPointId, relayPointIds),
      and(
        eq(deliverySteps.handlerType, 'RELAY_POINT'),
        inArray(deliverySteps.handlerId, relayPointIds),
      ),
      and(
        eq(deliverySteps.recipientType, 'RELAY_POINT'),
        inArray(deliverySteps.recipientId, relayPointIds),
      ),
    );
  }
}
