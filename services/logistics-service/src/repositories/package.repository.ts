import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, and, desc, or, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { packages, NewPackage, Package, packageStatusEnum } from '../database/schema';

@Injectable()
export class PackageRepositoryService {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) { }

  async create(packageData: NewPackage): Promise<Package> {
    const [newPackage] = await this.db
      .insert(packages)
      .values(packageData)
      .returning();
    return newPackage;
  }

  async findById(id: string): Promise<Package | null> {
    const [packageFound] = await this.db
      .select()
      .from(packages)
      .where(eq(packages.id, id))
      .limit(1);
    return packageFound || null;
  }

  async findByCode(code: string): Promise<Package | null> {
    const [packageFound] = await this.db
      .select()
      .from(packages)
      .where(eq(packages.code, code))
      .limit(1);
    return packageFound || null;
  }

  async findByOrderId(orderId: string): Promise<Package | null> {
    const [packageFound] = await this.db
      .select()
      .from(packages)
      .where(eq(packages.orderId, orderId))
      .limit(1);
    return packageFound || null;
  }

  async findByStatus(status: 'CREATED' | 'DEPOSITED' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED'): Promise<Package[]> {
    return await this.db
      .select()
      .from(packages)
      .where(eq(packages.status, status))
      .orderBy(packages.createdAt);
  }

  async findBySellerId(sellerId: string): Promise<Package[]> {
    return await this.db
      .select()
      .from(packages)
      .where(eq(packages.sellerId, sellerId))
      .orderBy(desc(packages.createdAt));
  }

  async findByBuyerId(buyerId: string): Promise<Package[]> {
    return await this.db
      .select()
      .from(packages)
      .where(eq(packages.buyerId, buyerId))
      .orderBy(desc(packages.createdAt));
  }

  async updateStatus(id: string, status: typeof packageStatusEnum.enumValues[number]): Promise<Package | null> {
    const [updated] = await this.db
      .update(packages)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(packages.id, id))
      .returning();
    return updated || null;
  }

  async updateQRCodePath(id: string, qrCodePath: string): Promise<Package | null> {
    const [updated] = await this.db
      .update(packages)
      .set({
        qrCodePath,
        updatedAt: new Date()
      })
      .where(eq(packages.id, id))
      .returning();
    return updated || null;
  }

  async update(id: string, data: Partial<Pick<Package, 'initialRelayPointId' | 'finalRelayPointId' | 'status' | 'description' | 'qrCodePath'>>): Promise<Package | null> {
    const [updated] = await this.db
      .update(packages)
      .set({
        ...data,
        updatedAt: new Date()
      } as any)
      .where(eq(packages.id, id))
      .returning();
    return updated || null;
  }

  /**
   * Find packages at a relay point
   * Used for /my-relay-point page (Relay Point Representative role)
   * @param relayPointId Relay point ID
   * @param statusFilter 'current' (pending/active), 'history' (completed/failed/skipped), or 'all'
   */
  async findPackagesAtRelayPoint(
    relayPointId: string,
    statusFilter?: 'current' | 'history' | 'all'
  ): Promise<any[]> {
    const { deliveries, deliverySteps, relayPoints } = schema;

    // Build status condition
    let statusCondition;
    if (statusFilter === 'current') {
      statusCondition = or(
        eq(deliverySteps.status, 'pending'),
        eq(deliverySteps.status, 'active')
      );
    } else if (statusFilter === 'history') {
      statusCondition = or(
        eq(deliverySteps.status, 'completed'),
        eq(deliverySteps.status, 'failed'),
        eq(deliverySteps.status, 'skipped')
      );
    } else {
      statusCondition = sql`1=1`; // all statuses
    }

    // Query with joins to get package, delivery, and step information
    const result = await this.db
      .select({
        // Package information
        packageId: packages.id,
        packageCode: packages.code,
        packageWeightGrams: packages.weightGrams,
        packageHeightCm: packages.heightCm,
        packageWidthCm: packages.widthCm,
        packageStatus: packages.status,
        packageDescription: packages.description,
        packageSellerId: packages.sellerId,
        packageBuyerId: packages.buyerId,

        // Delivery information
        deliveryId: deliveries.id,
        deliveryStatus: deliveries.status,
        deliveryEstimatedEnd: deliveries.estimatedEnd,

        // Step information
        stepId: deliverySteps.id,
        stepStatus: deliverySteps.status,
        stepDescription: deliverySteps.description,
        stepStartedAt: deliverySteps.startedAt,
        stepCompletedAt: deliverySteps.completedAt,
        stepHandlerType: deliverySteps.handlerType,
        stepRecipientType: deliverySteps.recipientType,

        // Relay point information
        relayPointName: relayPoints.name,
        relayPointAddress: relayPoints.address,
        relayPointCity: relayPoints.city,
      })
      .from(deliverySteps)
      .innerJoin(deliveries, eq(deliverySteps.deliveryId, deliveries.id))
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .leftJoin(relayPoints, eq(deliverySteps.relayPointId, relayPoints.id))
      .where(
        and(
          eq(deliverySteps.relayPointId, relayPointId),
          statusCondition
        )
      )
      .orderBy(desc(deliverySteps.createdAt));

    return result;
  }
}