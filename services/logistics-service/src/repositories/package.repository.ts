import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc, and } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { packages, NewPackage, Package, packageStatusEnum } from '../database/schema';

@Injectable()
export class PackageRepository {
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

  async findByOrderId(orderId: string): Promise<Package[]> {
    return await this.db
      .select()
      .from(packages)
      .where(eq(packages.orderId, orderId))
      .orderBy(desc(packages.createdAt));
  }

  async findByOrderAndSeller(orderId: string, sellerId: string): Promise<Package[]> {
    return await this.db
      .select()
      .from(packages)
      .where(and(eq(packages.orderId, orderId), eq(packages.sellerId, sellerId)))
      .orderBy(desc(packages.createdAt));
  }

  async findByStatus(status: 'CREATED' | 'DELIVERED' | 'RETURNED'): Promise<Package[]> {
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

}
