import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc, and, inArray, gte } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { transporters, NewTransporter, Transporter, transporterStatusEnum, transporterTypeEnum } from '../database/schema';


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

  async findByRepresentantId(representantId: string): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(eq(transporters.representantId, representantId))
      .orderBy(desc(transporters.createdAt));
  }

  async findAvailable(): Promise<Transporter[]> {
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        eq(transporters.status, 'LIBRE'),
        eq(transporters.isAvailable, true)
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
        eq(transporters.isAvailable, true)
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
        gte(transporters.capacityWeightGrams, minWeightGrams),
        gte(transporters.capacityHeightCm, minHeightCm),
        gte(transporters.capacityWidthCm, minWidthCm)
      ))
      .orderBy(transporters.capacityWeightGrams);
  }

  async findByZone(zone: string): Promise<Transporter[]> {
    // Utilisation de LIKE pour recherche dans le champ zones (JSON ou texte)
    return await this.db
      .select()
      .from(transporters)
      .where(and(
        eq(transporters.status, 'LIBRE'),
        eq(transporters.isAvailable, true)
        // TODO: Implement zone search logic based on your zones format
      ))
      .orderBy(transporters.name);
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

  async delete(id: string): Promise<Transporter | null> {
    const [deleted] = await this.db
      .delete(transporters)
      .where(eq(transporters.id, id))
      .returning();
    return deleted || null;
  }
}
