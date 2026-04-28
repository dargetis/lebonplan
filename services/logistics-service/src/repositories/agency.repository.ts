import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, desc, and, ilike, or, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { agencies, NewAgency, Agency, agencyTransporter, agencyRelayPoint, relayPoints, RelayPoint } from '../database/schema';

@Injectable()
export class AgencyRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) { }

  /**
   * Créer une nouvelle agence
   */
  async create(agencyData: NewAgency): Promise<Agency> {
    const [newAgency] = await this.db
      .insert(agencies)
      .values(agencyData)
      .returning();
    return newAgency;
  }

  /**
   * Trouver une agence par ID
   */
  async findById(id: string): Promise<Agency | null> {
    const [agency] = await this.db
      .select()
      .from(agencies)
      .where(eq(agencies.id, id))
      .limit(1);
    return agency || null;
  }

  /**
   * Trouver l'agence d'un propriétaire (agency_owner)
   */
  async findByOwnerId(ownerId: string): Promise<Agency | null> {
    const [agency] = await this.db
      .select()
      .from(agencies)
      .where(eq(agencies.ownerId, ownerId))
      .limit(1);
    return agency || null;
  }

  async findByInvitationCode(invitationCode: string): Promise<Agency | null> {
    const [agency] = await this.db
      .select()
      .from(agencies)
      .where(eq(agencies.invitationCode, invitationCode))
      .limit(1);
    return agency || null;
  }

  /**
   * Lister toutes les agences (pour admin)
   */
  async findAll(): Promise<Agency[]> {
    return await this.db
      .select()
      .from(agencies)
      .orderBy(desc(agencies.createdAt));
  }

  /**
   * Lister les agences actives uniquement
   */
  async findActive(): Promise<Agency[]> {
    return await this.db
      .select()
      .from(agencies)
      .where(
        and(
          eq(agencies.isActive, true),
          or(
            eq(agencies.kycStatus, 'approved'),
            eq(agencies.kycStatus, 'exempt'),
          ),
        ),
      )
      .orderBy(agencies.name);
  }

  /**
   * Mettre à jour une agence
   */
  async update(id: string, updateData: Partial<NewAgency>): Promise<Agency | null> {
    const [updated] = await this.db
      .update(agencies)
      .set({
        ...updateData,
        updatedAt: new Date()
      })
      .where(eq(agencies.id, id))
      .returning();
    return updated || null;
  }

  /**
   * Activer/Désactiver une agence
   */
  async setActive(id: string, isActive: boolean): Promise<Agency | null> {
    const [updated] = await this.db
      .update(agencies)
      .set({
        isActive,
        updatedAt: new Date()
      })
      .where(eq(agencies.id, id))
      .returning();
    return updated || null;
  }

  /**
   * Supprimer une agence
   * ⚠️ CASCADE: supprime aussi les associations (agency_transporter, agency_relay_point) et les tarifs
   */
  async delete(id: string): Promise<Agency | null> {
    const [deleted] = await this.db
      .delete(agencies)
      .where(eq(agencies.id, id))
      .returning();
    return deleted || null;
  }

  /**
   * Ajouter un transporteur à une agence
   */
  async addTransporter(agencyId: string, transporterId: string): Promise<void> {
    await this.db
      .insert(agencyTransporter)
      .values({
        agencyId,
        transporterId,
      });
  }

  /**
   * Retirer un transporteur d'une agence
   */
  async removeTransporter(agencyId: string, transporterId: string): Promise<void> {
    await this.db
      .delete(agencyTransporter)
      .where(
        and(
          eq(agencyTransporter.agencyId, agencyId),
          eq(agencyTransporter.transporterId, transporterId)
        )
      );
  }

  /**
   * Lister les transporteurs d'une agence
   */
  async findTransportersByAgencyId(agencyId: string): Promise<string[]> {
    const results = await this.db
      .select({ transporterId: agencyTransporter.transporterId })
      .from(agencyTransporter)
      .where(eq(agencyTransporter.agencyId, agencyId));
    return results.map(r => r.transporterId);
  }

  /**
   * Trouver l'agence d'un transporteur
   */
  async findAgencyByTransporterId(transporterId: string): Promise<string | null> {
    const [result] = await this.db
      .select({ agencyId: agencyTransporter.agencyId })
      .from(agencyTransporter)
      .where(eq(agencyTransporter.transporterId, transporterId))
      .limit(1);
    return result?.agencyId || null;
  }

  /**
   * Ajouter un point relais à une agence
   */
  async addRelayPoint(agencyId: string, relayPointId: string): Promise<void> {
    await this.db
      .insert(agencyRelayPoint)
      .values({
        agencyId,
        relayPointId,
      });
  }

  /**
   * Retirer un point relais d'une agence
   */
  async removeRelayPoint(agencyId: string, relayPointId: string): Promise<void> {
    await this.db
      .delete(agencyRelayPoint)
      .where(
        and(
          eq(agencyRelayPoint.agencyId, agencyId),
          eq(agencyRelayPoint.relayPointId, relayPointId)
        )
      );
  }

  /**
   * Lister les points relais d'une agence
   */
  async findRelayPointsByAgencyId(agencyId: string): Promise<string[]> {
    const results = await this.db
      .select({ relayPointId: agencyRelayPoint.relayPointId })
      .from(agencyRelayPoint)
      .where(eq(agencyRelayPoint.agencyId, agencyId));
    return results.map(r => r.relayPointId);
  }

  /**
   * Lister les points relais d'une agence avec recherche par nom et limite (en BD).
   */
  async findRelayPointsByAgencyIdWithSearch(
    agencyId: string,
    options?: { q?: string; limit?: number }
  ): Promise<RelayPoint[]> {
    const conditions = [eq(agencyRelayPoint.agencyId, agencyId)];
    const qTrimmed = options?.q?.trim();
    if (qTrimmed) {
      conditions.push(ilike(relayPoints.name, `%${qTrimmed}%`));
    }

    const query = this.db
      .select()
      .from(agencyRelayPoint)
      .innerJoin(relayPoints, eq(agencyRelayPoint.relayPointId, relayPoints.id))
      .where(and(...conditions))
      .orderBy(relayPoints.name);

    const limit = options?.limit;
    const rows = limit != null && limit > 0 ? await query.limit(limit) : await query;
    return rows.map((r) => r.relay_points);
  }

  /**
   * Trouver l'agence d'un point relais
   */
  async findAgencyByRelayPointId(relayPointId: string): Promise<string | null> {
    const [result] = await this.db
      .select({ agencyId: agencyRelayPoint.agencyId })
      .from(agencyRelayPoint)
      .where(eq(agencyRelayPoint.relayPointId, relayPointId))
      .limit(1);
    return result?.agencyId || null;
  }

  async findActiveAgencyRelayPointsByCity(
    city: string,
  ): Promise<Array<{ agencyId: string; relayPoint: RelayPoint }>> {
    const normalizedCity = city.trim().toLowerCase();

    const rows = await this.db
      .select({
        agencyId: agencyRelayPoint.agencyId,
        relayPoint: relayPoints,
      })
      .from(agencyRelayPoint)
      .innerJoin(agencies, eq(agencyRelayPoint.agencyId, agencies.id))
      .innerJoin(relayPoints, eq(agencyRelayPoint.relayPointId, relayPoints.id))
      .where(
        and(
          eq(agencies.isActive, true),
          or(
            eq(agencies.kycStatus, 'approved'),
            eq(agencies.kycStatus, 'exempt'),
          ),
          eq(relayPoints.status, 'active'),
          or(
            eq(relayPoints.kycStatus, 'approved'),
            eq(relayPoints.kycStatus, 'exempt'),
          ),
          sql`lower(trim(${relayPoints.city})) = ${normalizedCity}`,
        ),
      )
      .orderBy(relayPoints.name);

    return rows.map((row) => ({
      agencyId: row.agencyId,
      relayPoint: row.relayPoint,
    }));
  }
}
