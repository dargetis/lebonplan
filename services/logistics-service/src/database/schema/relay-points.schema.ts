import { pgTable, uuid, varchar, text, decimal, pgEnum, integer, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { actorKycStatusEnum } from './transporters.schema';

export const relayPointStatusEnum = pgEnum('relay_point_status', [
  'active',
  'maintenance',
  'full'
]);

export const relayPoints = pgTable('relay_points', {
  id: uuid('id').primaryKey().defaultRandom(),
  representantId: varchar('representant_id', { length: 255 }).notNull(), // User ID from users-service
  name: varchar('name', { length: 255 }).notNull(),
  address: text('address').notNull(),

  // NOUVEAU: Localisation obligatoire pour calculs de pricing
  city: varchar('city', { length: 100 }).notNull(),
  latitude: decimal('latitude', { precision: 10, scale: 8 }).notNull(),
  longitude: decimal('longitude', { precision: 11, scale: 8 }).notNull(),

  // NOUVEAU: Métadonnées optionnelles (ex: Google Maps data)
  metadata: jsonb('metadata'),
  // Exemple: { "googleFormattedAddress": "...", "source": "geocoding", "geocodedAt": "2025-01-15T..." }

  capacityWeightGrams: integer('capacity_weight_grams').notNull(), // en grammes
  capacityHeightCm: integer('capacity_height_cm').notNull(), // en cm
  capacityWidthCm: integer('capacity_width_cm').notNull(), // en cm
  contactPerson: varchar('contact_person', { length: 255 }),
  contactPhone: varchar('contact_phone', { length: 20 }),
  contactEmail: varchar('contact_email', { length: 255 }),
  status: relayPointStatusEnum('status').notNull().default('active'),
  kycStatus: actorKycStatusEnum('kyc_status').notNull().default('pending'),
  openingHours: text('opening_hours'),
  specialInstructions: text('special_instructions'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type RelayPoint = typeof relayPoints.$inferSelect;
export type NewRelayPoint = typeof relayPoints.$inferInsert;
