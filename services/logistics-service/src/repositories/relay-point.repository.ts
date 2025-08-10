import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc, and } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { relayPoints, NewRelayPoint, RelayPoint, relayPointStatusEnum } from '../database/schema';

@Injectable()
export class RelayPointRepositoryService {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) { }

  async create(relayPointData: NewRelayPoint): Promise<RelayPoint> {
    const [newRelayPoint] = await this.db
      .insert(relayPoints)
      .values(relayPointData)
      .returning();
    return newRelayPoint;
  }

  async findById(id: string): Promise<RelayPoint | null> {
    const [relayPoint] = await this.db
      .select()
      .from(relayPoints)
      .where(eq(relayPoints.id, id))
      .limit(1);
    return relayPoint || null;
  }

  async findByRepresentantId(representantId: string): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(eq(relayPoints.representantId, representantId))
      .orderBy(desc(relayPoints.createdAt));
  }

  async findActive(): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        eq(relayPoints.isActive, true)
      ))
      .orderBy(relayPoints.name);
  }

  async findAvailable(): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        eq(relayPoints.isActive, true)
      ))
      .orderBy(relayPoints.name);
  }

  async findByLocation(latitude: number, longitude: number, radiusKm: number): Promise<RelayPoint[]> {
    // Simplified version - TODO: implement proper geolocation search
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        eq(relayPoints.isActive, true)
      ))
      .orderBy(relayPoints.name);
  }

  async updateStatus(id: string, status: typeof relayPointStatusEnum.enumValues[number]): Promise<RelayPoint | null> {
    const [updated] = await this.db
      .update(relayPoints)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(relayPoints.id, id))
      .returning();
    return updated || null;
  }

  async updateCapacities(id: string, capacityWeight: string, capacityHeight: string, capacityWidth: string): Promise<RelayPoint | null> {
    const [updated] = await this.db
      .update(relayPoints)
      .set({
        capacityWeight,
        capacityHeight,
        capacityWidth,
        updatedAt: new Date()
      })
      .where(eq(relayPoints.id, id))
      .returning();
    return updated || null;
  }

  async setInactive(id: string): Promise<RelayPoint | null> {
    const [updated] = await this.db
      .update(relayPoints)
      .set({
        isActive: false,
        status: 'inactive',
        updatedAt: new Date()
      })
      .where(eq(relayPoints.id, id))
      .returning();
    return updated || null;
  }

  async findByCapacityRequirements(minWeight: string, minHeight: string, minWidth: string): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        eq(relayPoints.isActive, true)
        // TODO: Add capacity comparison logic based on your capacity format
      ))
      .orderBy(relayPoints.name);
  }

  async update(id: string, updateData: Partial<NewRelayPoint>): Promise<RelayPoint | null> {
    const [updated] = await this.db
      .update(relayPoints)
      .set({
        ...updateData,
        updatedAt: new Date()
      })
      .where(eq(relayPoints.id, id))
      .returning();
    return updated || null;
  }
}