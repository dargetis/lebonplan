import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc, and, ilike, or, sql, inArray } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import {
  relayPoints,
  NewRelayPoint,
  RelayPoint,
  relayPointStatusEnum,
  packages,
  deliverySteps,
  agencies,
  agencyRelayPoint,
} from '../database/schema';

const relayPointOperationalKycCondition = or(
  eq(relayPoints.kycStatus, 'approved'),
  and(
    eq(relayPoints.kycStatus, 'exempt'),
    sql`exists (
      select 1
      from ${agencyRelayPoint}
      inner join ${agencies} on ${agencyRelayPoint.agencyId} = ${agencies.id}
      where ${agencyRelayPoint.relayPointId} = ${relayPoints.id}
        and ${agencies.isActive} = true
        and ${agencies.kycStatus} in ('approved', 'exempt')
    )`,
  ),
);

@Injectable()
export class RelayPointRepository {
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

  async findByIds(ids: string[]): Promise<RelayPoint[]> {
    if (ids.length === 0) return [];

    return await this.db
      .select()
      .from(relayPoints)
      .where(inArray(relayPoints.id, ids));
  }

  async findByRepresentantId(representantId: string): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(eq(relayPoints.representantId, representantId))
      .orderBy(desc(relayPoints.createdAt));
  }

  async findEligibleByRepresentantId(representantId: string): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.representantId, representantId),
        relayPointOperationalKycCondition,
      ))
      .orderBy(desc(relayPoints.createdAt));
  }

  async findActive(packageDimensions?: {
    weight?: number;
    height?: number;
    width?: number;
  }): Promise<RelayPoint[]> {
    const baseConditions = [
      eq(relayPoints.status, 'active'),
      relayPointOperationalKycCondition,
    ];
    
    // Ajouter les filtres de compatibilité si des dimensions sont fournies
    if (packageDimensions) {
      if (packageDimensions.weight) {
        // Comparaison directe avec capacityWeightGrams (en grammes)
        baseConditions.push(sql`${relayPoints.capacityWeightGrams} >= ${packageDimensions.weight}`);
      }
      
      if (packageDimensions.height) {
        // Comparaison directe avec capacityHeightCm 
        baseConditions.push(sql`${relayPoints.capacityHeightCm} >= ${packageDimensions.height}`);
      }
      
      if (packageDimensions.width) {
        // Comparaison directe avec capacityWidthCm
        baseConditions.push(sql`${relayPoints.capacityWidthCm} >= ${packageDimensions.width}`);
      }
    }

    const query = this.db
      .select()
      .from(relayPoints)
      .where(and(...baseConditions));

    return await query.orderBy(relayPoints.name);
  }

  async findAvailable(): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        relayPointOperationalKycCondition,
      ))
      .orderBy(relayPoints.name);
  }

  /** Tous les points relais, sans filtre de statut (usage admin). */
  async findAll(): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .orderBy(relayPoints.name);
  }

  async findAllByKycStatus(kycStatus?: 'pending' | 'approved' | 'rejected' | 'exempt'): Promise<RelayPoint[]> {
    if (!kycStatus) {
      return this.findAll();
    }

    return await this.db
      .select()
      .from(relayPoints)
      .where(eq(relayPoints.kycStatus, kycStatus))
      .orderBy(relayPoints.name);
  }

  async findByLocation(latitude: number, longitude: number, radiusKm: number = 10): Promise<RelayPoint[]> {
    // Simple bounding box search - more efficient than Haversine for basic proximity
    const latDelta = radiusKm / 111; // Approximate degrees latitude per km
    const lngDelta = radiusKm / (111 * Math.cos(latitude * Math.PI / 180)); // Adjust for longitude
    
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        relayPointOperationalKycCondition,
        sql`${relayPoints.latitude}::float BETWEEN ${latitude - latDelta} AND ${latitude + latDelta}`,
        sql`${relayPoints.longitude}::float BETWEEN ${longitude - lngDelta} AND ${longitude + lngDelta}`
      ))
      .orderBy(relayPoints.name);
  }

  async findByAddress(searchTerm: string): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        relayPointOperationalKycCondition,
        ilike(relayPoints.address, `%${searchTerm}%`)
      ))
      .orderBy(relayPoints.name);
  }

  async findByCity(city: string): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        relayPointOperationalKycCondition,
        or(
          ilike(relayPoints.address, `%${city}%`),
          ilike(relayPoints.name, `%${city}%`)
        )
      ))
      .orderBy(relayPoints.name);
  }

  async searchNearby(searchParams: {
    address?: string;
    city?: string; 
    latitude?: number;
    longitude?: number;
    radiusKm?: number;
    packageWeight?: number;
    packageHeight?: number;
    packageWidth?: number;
  }): Promise<RelayPoint[]> {
    console.log('🔍 REPOSITORY: searchNearby called with params:', JSON.stringify(searchParams, null, 2));
    
    const conditions: any[] = [
      eq(relayPoints.status, 'active'),
      relayPointOperationalKycCondition,
    ];

    // Priority: coordinates > address > city
    if (searchParams.latitude && searchParams.longitude) {
      const radiusKm = searchParams.radiusKm || 10;
      const latDelta = radiusKm / 111;
      const lngDelta = radiusKm / (111 * Math.cos(searchParams.latitude * Math.PI / 180));
      
      console.log('🔍 REPOSITORY: Using coordinate search with radiusKm:', radiusKm);
      
      conditions.push(
        sql`${relayPoints.latitude}::float BETWEEN ${searchParams.latitude - latDelta} AND ${searchParams.latitude + latDelta}`,
        sql`${relayPoints.longitude}::float BETWEEN ${searchParams.longitude - lngDelta} AND ${searchParams.longitude + lngDelta}`
      );
    } else if (searchParams.address) {
      console.log('🔍 REPOSITORY: Using address search for:', searchParams.address);
      conditions.push(ilike(relayPoints.address, `%${searchParams.address}%`));
    } else if (searchParams.city) {
      console.log('🔍 REPOSITORY: Using city search for:', searchParams.city);
      conditions.push(or(
        ilike(relayPoints.address, `%${searchParams.city}%`),
        ilike(relayPoints.name, `%${searchParams.city}%`)
      ));
    }

    // Ajouter les filtres de compatibilité si des dimensions sont fournies
    if (searchParams.packageWeight) {
      console.log('🔍 REPOSITORY: Adding weight filter:', searchParams.packageWeight);
      conditions.push(sql`${relayPoints.capacityWeightGrams} >= ${searchParams.packageWeight}`);
    }
    
    if (searchParams.packageHeight) {
      console.log('🔍 REPOSITORY: Adding height filter:', searchParams.packageHeight);
      conditions.push(sql`${relayPoints.capacityHeightCm} >= ${searchParams.packageHeight}`);
    }
    
    if (searchParams.packageWidth) {
      console.log('🔍 REPOSITORY: Adding width filter:', searchParams.packageWidth);
      conditions.push(sql`${relayPoints.capacityWidthCm} >= ${searchParams.packageWidth}`);
    }

    console.log('🔍 REPOSITORY: Total conditions count:', conditions.length);

    const results = await this.db
      .select()
      .from(relayPoints)
      .where(and(...conditions))
      .orderBy(relayPoints.name)
      .limit(20); // Reasonable limit for search results

    console.log('🔍 REPOSITORY: Query returned', results.length, 'relay points');
    if (results.length > 0) {
      console.log('🔍 REPOSITORY: First result:', {
        id: results[0].id,
        name: results[0].name,
        address: results[0].address,
        status: results[0].status
      });
    }

    return results;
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

  async updateCapacities(id: string, capacityWeightGrams: number, capacityHeightCm: number, capacityWidthCm: number): Promise<RelayPoint | null> {
    const [updated] = await this.db
      .update(relayPoints)
      .set({
        capacityWeightGrams,
        capacityHeightCm,
        capacityWidthCm,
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
        status: 'maintenance', // Plus de isActive, on utilise le status
        updatedAt: new Date()
      })
      .where(eq(relayPoints.id, id))
      .returning();
    return updated || null;
  }

  async findByCapacityRequirements(minWeightGrams: number, minHeightCm: number, minWidthCm: number): Promise<RelayPoint[]> {
    return await this.db
      .select()
      .from(relayPoints)
      .where(and(
        eq(relayPoints.status, 'active'),
        relayPointOperationalKycCondition,
        sql`${relayPoints.capacityWeightGrams} >= ${minWeightGrams}`,
        sql`${relayPoints.capacityHeightCm} >= ${minHeightCm}`,
        sql`${relayPoints.capacityWidthCm} >= ${minWidthCm}`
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

  async countPackageReferences(id: string): Promise<number> {
    const result = await this.db
      .select({
        count: sql<number>`count(*)`,
      })
      .from(packages)
      .where(or(
        eq(packages.initialRelayPointId, id),
        eq(packages.finalRelayPointId, id),
      ));

    return Number(result[0]?.count || 0);
  }

  async countDeliveryStepReferences(id: string): Promise<number> {
    const result = await this.db
      .select({
        count: sql<number>`count(*)`,
      })
      .from(deliverySteps)
      .where(or(
        and(eq(deliverySteps.handlerType, 'RELAY_POINT'), eq(deliverySteps.handlerId, id)),
        and(eq(deliverySteps.recipientType, 'RELAY_POINT'), eq(deliverySteps.recipientId, id)),
        eq(deliverySteps.relayPointId, id),
      ));

    return Number(result[0]?.count || 0);
  }

  async delete(id: string): Promise<RelayPoint | null> {
    const [deleted] = await this.db
      .delete(relayPoints)
      .where(eq(relayPoints.id, id))
      .returning();
    return deleted || null;
  }
}
