import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { deliveries, NewDelivery, Delivery, deliveryStatusEnum } from '../database/schema';

@Injectable()
export class DeliveryRepositoryService {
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

  async findByTransporterId(transporterId: string): Promise<Delivery[]> {
    return await this.db
      .select()
      .from(deliveries)
      .where(eq(deliveries.transporterId, transporterId))
      .orderBy(desc(deliveries.createdAt));
  }

  async updateStatus(id: string, status: typeof deliveryStatusEnum.enumValues[number]): Promise<Delivery | null> {
    const [updated] = await this.db
      .update(deliveries)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(deliveries.id, id))
      .returning();
    return updated || null;
  }

  async startDelivery(id: string, transporterId: string): Promise<Delivery | null> {
    const [updated] = await this.db
      .update(deliveries)
      .set({
        transporterId,
        status: 'in_progress',
        startedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(deliveries.id, id))
      .returning();
    return updated || null;
  }

  async completeDelivery(id: string): Promise<Delivery | null> {
    const [updated] = await this.db
      .update(deliveries)
      .set({
        status: 'completed',
        completedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(deliveries.id, id))
      .returning();
    return updated || null;
  }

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
}