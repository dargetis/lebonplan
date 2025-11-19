import { pgTable, uuid, timestamp, primaryKey, unique } from 'drizzle-orm/pg-core';
import { agencies } from './agencies.schema';
import { transporters } from './transporters.schema';

/**
 * Table d'association Many-to-Many: Agencies ↔ Transporters
 *
 * Permet de lier des transporteurs (véhicules) à des agences.
 *
 * Contrainte UNIQUE sur transporterId:
 * - Un transporteur ne peut appartenir qu'à UNE agence à la fois
 * - Structure many-to-many permet évolution future (relâcher contrainte)
 *
 * Transporteurs sans entrée dans cette table = indépendants
 */
export const agencyTransporter = pgTable('agency_transporter', {
  agencyId: uuid('agency_id')
    .notNull()
    .references(() => agencies.id, { onDelete: 'cascade' }),

  transporterId: uuid('transporter_id')
    .notNull()
    .references(() => transporters.id, { onDelete: 'cascade' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.agencyId, table.transporterId] }),
  // CONTRAINTE: Un transporteur ne peut être que dans UNE agence
  uniqueTransporter: unique().on(table.transporterId),
}));

export type AgencyTransporter = typeof agencyTransporter.$inferSelect;
export type NewAgencyTransporter = typeof agencyTransporter.$inferInsert;
