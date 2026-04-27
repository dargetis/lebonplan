import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc, and, inArray, gte, or, sql, count } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import {
  transporters,
  NewTransporter,
  Transporter,
  transporterStatusEnum,
  transporterTypeEnum,
  actorKycStatusEnum,
  deliverySteps,
  agencies,
  agencyTransporter,
} from '../database/schema';

const transporterOperationalKycCondition = or(
  eq(transporters.kycStatus, 'approved'),
  and(
    eq(transporters.kycStatus, 'exempt'),
    sql`exists (
      select 1
      from ${agencyTransporter}
      inner join ${agencies} on ${agencyTransporter.agencyId} = ${agencies.id}
      where ${agencyTransporter.transporterId} = ${transporters.id}
        and ${agencies.isActive} = true
        and ${agencies.kycStatus} in ('approved', 'exempt')
    )`,
  ),
);


@Injectable()
export class TransporterRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) { }

  async create(transporterData: NewTransporter): Promise<Transporter> {
    const [newTransporter] = await this.db
      .insert(transporters)
      .values(transporterData)
      .returning();
    return newTransporter;
  }

  async findById(id: string): Promise<Transporter | null> {
    const [transporter] = await this.db
      .select()
      .from(transporters)
      .where(eq(transporters.id, id))
      .limit(1);
    return transporter || null;
  }

  async findByIds(ids: string[]): Promise<Transporter[]> {
    if (ids.length === 0) return [];

    return await this.db
      .select()
      .from(transporters)
      .where(inArray(transporters.id, ids));
  }

  async findAll(): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .orderBy(desc(transporters.createdAt));
  }

  async findAllByKycStatus(kycStatus?: typeof actorKycStatusEnum.enumValues[number]): Promise<Transporter[]> {
    const query = this.db
      .select()
      .from(transporters)
      .orderBy(desc(transporters.createdAt));

    if (!kycStatus) {
      return await query;
    }

    return await this.db
      .select()
      .from(transporters)
      .where(eq(transporters.kycStatus, kycStatus))
      .orderBy(desc(transporters.createdAt));
  }

  async findByRepresentantId(representantId: string): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(eq(transporters.representantId, representantId))
      .orderBy(desc(transporters.createdAt));
  }

  async findEligibleByRepresentantId(representantId: string): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        eq(transporters.representantId, representantId),
        transporterOperationalKycCondition,
      ))
      .orderBy(desc(transporters.createdAt));
  }

  async findAvailable(): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        eq(transporters.status, 'LIBRE'),
        eq(transporters.isAvailable, true),
        transporterOperationalKycCondition,
      ))
      .orderBy(transporters.name);
  }

  async findByType(type: typeof transporterTypeEnum.enumValues[number]): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        eq(transporters.type, type),
        eq(transporters.status, 'LIBRE'),
        eq(transporters.isAvailable, true),
        transporterOperationalKycCondition,
      ))
      .orderBy(transporters.name);
  }

  async findByCapacityRequirements(minWeightGrams: number, minHeightCm: number, minWidthCm: number): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        eq(transporters.status, 'LIBRE'),
        eq(transporters.isAvailable, true),
        transporterOperationalKycCondition,
        gte(transporters.capacityWeightGrams, minWeightGrams),
        gte(transporters.capacityHeightCm, minHeightCm),
        gte(transporters.capacityWidthCm, minWidthCm)
      ))
      .orderBy(transporters.capacityWeightGrams);
  }

  async findByZone(zone: string): Promise<Transporter[]> {
    return this.findAvailableByZone(zone);
  }

  /**
   * Trouve les transporteurs disponibles couvrant une ville donnée.
   * cityKey format: "cm:douala"
   */
  async findAvailableByZone(cityKey: string): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        eq(transporters.status, 'LIBRE'),
        eq(transporters.isAvailable, true),
        transporterOperationalKycCondition,
        sql`${transporters.zones} @> ${JSON.stringify([cityKey])}::jsonb`,
      ))
      .orderBy(transporters.name);
  }

  /**
   * Trouve les transporteurs disponibles couvrant DEUX villes (INTER_CITY).
   * Les IDs sont filtrés pour ne garder que ceux appartenant à agencyTransporterIds.
   * cityKey format: "cm:douala"
   */
  async findAvailableByIdsAndZones(
    transporterIds: string[],
    cityKey1: string,
    cityKey2: string,
  ): Promise<Transporter[]> {
    if (transporterIds.length === 0) return [];
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        inArray(transporters.id, transporterIds),
        eq(transporters.status, 'LIBRE'),
        eq(transporters.isAvailable, true),
        transporterOperationalKycCondition,
        sql`${transporters.zones} @> ${JSON.stringify([cityKey1, cityKey2])}::jsonb`,
      ))
      .orderBy(transporters.name);
  }

  /**
   * Compte les steps complétés par chacun des transporteurs donnés.
   * Utilisé pour la sélection pondérée (score = completedSteps * 0.7 + daysSinceCreated * 0.3).
   */
  async countCompletedStepsByIds(transporterIds: string[]): Promise<Map<string, number>> {
    if (transporterIds.length === 0) return new Map();
    const rows = await this.db
      .select({
        handlerId: deliverySteps.handlerId,
        cnt: count(),
      })
      .from(deliverySteps)
      .where(and(
        eq(deliverySteps.handlerType, 'TRANSPORTER'),
        inArray(deliverySteps.handlerId, transporterIds),
        eq(deliverySteps.status, 'completed'),
      ))
      .groupBy(deliverySteps.handlerId);

    const result = new Map<string, number>();
    for (const row of rows) {
      result.set(row.handlerId, Number(row.cnt));
    }
    return result;
  }

  /**
   * Sélectionne le meilleur transporteur avec un tirage aléatoire pondéré.
   * Score : completedSteps * 0.7 + daysSinceCreated * 0.3
   * Un score plus élevé = plus de chances d'être sélectionné (expérience + ancienneté).
   * Si tous les scores sont 0 (nouveaux transporteurs sans historique), sélection aléatoire uniforme.
   */
  static selectWeighted(
    candidates: Transporter[],
    completedStepsMap: Map<string, number>,
  ): Transporter | null {
    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];

    const now = Date.now();
    const scored = candidates.map(t => {
      const completed = completedStepsMap.get(t.id) ?? 0;
      const daysSince = (now - t.createdAt.getTime()) / (1000 * 60 * 60 * 24);
      return { t, score: completed * 0.7 + daysSince * 0.3 };
    });

    const totalScore = scored.reduce((s, x) => s + x.score, 0);
    if (totalScore === 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    let rand = Math.random() * totalScore;
    for (const { t, score } of scored) {
      rand -= score;
      if (rand <= 0) return t;
    }
    return scored[scored.length - 1].t;
  }

  async updateStatus(id: string, status: typeof transporterStatusEnum.enumValues[number]): Promise<Transporter | null> {
    const [updated] = await this.db
      .update(transporters)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(transporters.id, id))
      .returning();
    return updated || null;
  }

  async setAvailable(id: string, isAvailable: boolean): Promise<Transporter | null> {
    const [updated] = await this.db
      .update(transporters)
      .set({
        isAvailable,
        status: isAvailable ? 'LIBRE' : 'ENCOURSE',
        updatedAt: new Date()
      })
      .where(eq(transporters.id, id))
      .returning();
    return updated || null;
  }

  async updateLocation(id: string, currentLocation: string): Promise<Transporter | null> {
    const [updated] = await this.db
      .update(transporters)
      .set({
        currentLocation,
        updatedAt: new Date()
      })
      .where(eq(transporters.id, id))
      .returning();
    return updated || null;
  }

  async updateCapacities(
    id: string,
    capacityWeightGrams: number,
    capacityHeightCm: number,
    capacityWidthCm: number
  ): Promise<Transporter | null> {
    const [updated] = await this.db
      .update(transporters)
      .set({
        capacityWeightGrams,
        capacityHeightCm,
        capacityWidthCm,
        updatedAt: new Date()
      })
      .where(eq(transporters.id, id))
      .returning();
    return updated || null;
  }

  async assignToDelivery(id: string): Promise<Transporter | null> {
    const [updated] = await this.db
      .update(transporters)
      .set({
        status: 'ENCOURSE',
        isAvailable: false,
        updatedAt: new Date()
      })
      .where(eq(transporters.id, id))
      .returning();
    return updated || null;
  }

  async completeDelivery(id: string): Promise<Transporter | null> {
    const [updated] = await this.db
      .update(transporters)
      .set({
        status: 'LIBRE',
        isAvailable: true,
        updatedAt: new Date()
      })
      .where(eq(transporters.id, id))
      .returning();
    return updated || null;
  }

  async update(id: string, updateData: Partial<NewTransporter>): Promise<Transporter | null> {
    const [updated] = await this.db
      .update(transporters)
      .set({
        ...updateData,
        updatedAt: new Date()
      })
      .where(eq(transporters.id, id))
      .returning();
    return updated || null;
  }

  async countDeliveryStepReferences(id: string): Promise<number> {
    const result = await this.db
      .select({
        count: sql<number>`count(*)`,
      })
      .from(deliverySteps)
      .where(or(
        and(eq(deliverySteps.handlerType, 'TRANSPORTER'), eq(deliverySteps.handlerId, id)),
        and(eq(deliverySteps.recipientType, 'TRANSPORTER'), eq(deliverySteps.recipientId, id)),
      ));

    return Number(result[0]?.count || 0);
  }

  async delete(id: string): Promise<Transporter | null> {
    const [deleted] = await this.db
      .delete(transporters)
      .where(eq(transporters.id, id))
      .returning();
    return deleted || null;
  }
}
