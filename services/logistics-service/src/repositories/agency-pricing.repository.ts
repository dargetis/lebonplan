import { Injectable, Inject } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { agencyPricings, type AgencyPricing, type NewAgencyPricing } from '../database/schema/agency-pricings.schema';
import * as schema from '../database/schema';

@Injectable()
export class AgencyPricingRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) {}

  async create(data: NewAgencyPricing): Promise<AgencyPricing> {
    const [result] = await this.db
      .insert(agencyPricings)
      .values(data)
      .returning();
    return result;
  }

  async findAll(): Promise<AgencyPricing[]> {
    return await this.db
      .select()
      .from(agencyPricings);
  }

  async findById(id: string): Promise<AgencyPricing | null> {
    const [result] = await this.db
      .select()
      .from(agencyPricings)
      .where(eq(agencyPricings.id, id))
      .limit(1);
    return result || null;
  }

  /**
   * Find all active routes for a specific agency
   */
  async findByAgency(agencyId: string): Promise<AgencyPricing[]> {
    return await this.db
      .select()
      .from(agencyPricings)
      .where(
        and(
          eq(agencyPricings.agencyId, agencyId),
          eq(agencyPricings.isActive, true)
        )
      );
  }

  /**
   * Find available routes from a specific city to a specific relay point
   * Used for inter-city pricing calculations
   */
  async findAvailableRoutes(params: {
    fromCity: string;
    toRelayPointId: string;
    maxWeightGrams: number;
  }): Promise<AgencyPricing[]> {
    const { fromCity, toRelayPointId, maxWeightGrams } = params;

    // Join with relay_points to filter by city
    const results = await this.db
      .select({
        agencyPricing: agencyPricings,
      })
      .from(agencyPricings)
      .innerJoin(
        schema.relayPoints,
        eq(agencyPricings.fromRelayPointId, schema.relayPoints.id)
      )
      .where(
        and(
          eq(schema.relayPoints.city, fromCity),
          eq(agencyPricings.toRelayPointId, toRelayPointId),
          eq(agencyPricings.isActive, true)
        )
      );

    // Filter by weight capacity
    return results
      .map(r => r.agencyPricing)
      .filter(ap => ap.maxWeightGrams >= maxWeightGrams);
  }

  /**
   * Find specific route between two relay points for an agency
   */
  async findRoute(
    agencyId: string,
    fromRelayPointId: string,
    toRelayPointId: string
  ): Promise<AgencyPricing | null> {
    const [result] = await this.db
      .select()
      .from(agencyPricings)
      .where(
        and(
          eq(agencyPricings.agencyId, agencyId),
          eq(agencyPricings.fromRelayPointId, fromRelayPointId),
          eq(agencyPricings.toRelayPointId, toRelayPointId),
          eq(agencyPricings.isActive, true)
        )
      )
      .limit(1);
    return result || null;
  }

  async update(id: string, data: Partial<NewAgencyPricing>): Promise<AgencyPricing | null> {
    const [updated] = await this.db
      .update(agencyPricings)
      .set({
        ...data,
        updatedAt: new Date()
      })
      .where(eq(agencyPricings.id, id))
      .returning();
    return updated || null;
  }

  async deactivate(id: string): Promise<AgencyPricing | null> {
    const [updated] = await this.db
      .update(agencyPricings)
      .set({
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(agencyPricings.id, id))
      .returning();
    return updated || null;
  }

  async delete(id: string): Promise<AgencyPricing | null> {
    const [deleted] = await this.db
      .delete(agencyPricings)
      .where(eq(agencyPricings.id, id))
      .returning();
    return deleted || null;
  }

  async deleteAll(): Promise<void> {
    await this.db.delete(agencyPricings);
  }
}
