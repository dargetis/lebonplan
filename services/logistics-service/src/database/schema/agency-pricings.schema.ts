import { pgTable, uuid, integer, timestamp, boolean, index } from 'drizzle-orm/pg-core';
import { agencies } from './agencies.schema';
import { relayPoints } from './relay-points.schema';

/**
 * Tarifs inter-ville configurés par les agences de transport
 * Exemple: FINEX Douala → Yaoundé: 3.5 FCFA/g, max 50kg
 *
 * ⚠️ BREAKING CHANGE:
 * - Ancien modèle: transporterId (confusion: transporteur ≠ agence)
 * - Nouveau modèle: agencyId (tout pricing est lié à une agence)
 *
 * Un tarif d'agence ne peut lier que des points relais de cette même agence.
 * Les points relais doivent appartenir à l'agence (vérifier dans agency_relay_point).
 */
export const agencyPricings = pgTable('agency_pricings', {
  id: uuid('id').primaryKey().defaultRandom(),

  // ✅ NOUVEAU: Lien vers l'agence propriétaire du tarif
  agencyId: uuid('agency_id')
    .notNull()
    .references(() => agencies.id, { onDelete: 'cascade' }), // CASCADE: si agence supprimée, ses tarifs partent aussi

  fromRelayPointId: uuid('from_relay_point_id')
    .notNull()
    .references(() => relayPoints.id, { onDelete: 'cascade' }),

  toRelayPointId: uuid('to_relay_point_id')
    .notNull()
    .references(() => relayPoints.id, { onDelete: 'cascade' }),

  pricePerGramFCFA: integer('price_per_gram_fcfa').notNull(),
  maxWeightGrams: integer('max_weight_grams').notNull(),
  estimatedDays: integer('estimated_days').default(1),

  isActive: boolean('is_active').notNull().default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  // Index pour recherche rapide de routes disponibles
  routeIdx: index('agency_pricings_route_idx').on(
    table.fromRelayPointId,
    table.toRelayPointId
  ),
  // ✅ NOUVEAU: Index sur agencyId pour filtrage rapide
  agencyIdx: index('agency_pricings_agency_idx').on(
    table.agencyId
  ),
}));

export type AgencyPricing = typeof agencyPricings.$inferSelect;
export type NewAgencyPricing = typeof agencyPricings.$inferInsert;
