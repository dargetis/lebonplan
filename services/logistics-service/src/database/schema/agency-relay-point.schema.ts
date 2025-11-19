import { pgTable, uuid, timestamp, primaryKey, unique } from 'drizzle-orm/pg-core';
import { agencies } from './agencies.schema';
import { relayPoints } from './relay-points.schema';

/**
 * Table d'association Many-to-Many: Agencies ↔ Relay Points
 *
 * Permet de lier des points relais (bureaux) à des agences.
 *
 * Contrainte UNIQUE sur relayPointId:
 * - Un point relais ne peut appartenir qu'à UNE agence à la fois
 * - Structure many-to-many permet évolution future (relâcher contrainte)
 *
 * Points relais sans entrée dans cette table = indépendants
 */
export const agencyRelayPoint = pgTable('agency_relay_point', {
  agencyId: uuid('agency_id')
    .notNull()
    .references(() => agencies.id, { onDelete: 'cascade' }),

  relayPointId: uuid('relay_point_id')
    .notNull()
    .references(() => relayPoints.id, { onDelete: 'cascade' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.agencyId, table.relayPointId] }),
  // CONTRAINTE: Un point relais ne peut être que dans UNE agence
  uniqueRelayPoint: unique().on(table.relayPointId),
}));

export type AgencyRelayPoint = typeof agencyRelayPoint.$inferSelect;
export type NewAgencyRelayPoint = typeof agencyRelayPoint.$inferInsert;
