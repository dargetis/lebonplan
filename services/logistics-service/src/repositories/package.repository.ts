import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, and, desc } from 'drizzle-orm';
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

  async findByTrackingCode(trackingCode: string): Promise<Package | null> {
    const [packageFound] = await this.db
      .select()
      .from(packages)
      .where(eq(packages.trackingCode, trackingCode))
      .limit(1);
    return packageFound || null;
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

  async assignRelayPoints(id: string, relayPointFromId: string, relayPointToId: string): Promise<Package | null> {
    const [updated] = await this.db
      .update(packages)
      .set({
        relayPointFromId,
        relayPointToId,
        updatedAt: new Date()
      })
      .where(eq(packages.id, id))
      .returning();
    return updated || null;
  }

  async assignTransporter(id: string, transporterId: string): Promise<Package | null> {
    const [updated] = await this.db
      .update(packages)
      .set({
        transporterId,
        updatedAt: new Date()
      })
      .where(eq(packages.id, id))
      .returning();
    return updated || null;
  }

  async setDelivered(id: string): Promise<Package | null> {
    const [updated] = await this.db
      .update(packages)
      .set({
        status: 'delivered',
        deliveredAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(packages.id, id))
      .returning();
    return updated || null;
  }

  async findPendingPackages(): Promise<Package[]> {
    return await this.db
      .select()
      .from(packages)
      .where(eq(packages.status, 'created'))
      .orderBy(packages.createdAt);
  }
}