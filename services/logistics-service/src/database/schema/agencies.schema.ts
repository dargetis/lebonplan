import { pgTable, uuid, varchar, text, boolean, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { actorKycStatusEnum } from './transporters.schema';

/**
 * Table agencies - Compagnies de transport
 *
 * Une agence (ex: FINEX) possède:
 * - Plusieurs transporteurs (véhicules)
 * - Plusieurs points relais (bureaux dans différentes villes)
 *
 * Relation avec transporteurs/points relais via tables de jonction:
 * - agency_transporter
 * - agency_relay_point
 */
export const agencies = pgTable('agencies', {
  id: uuid('id').primaryKey().defaultRandom(),

  // Propriétaire de l'agence (user avec rôle agency_owner)
  ownerId: varchar('owner_id', { length: 255 }).notNull(), // User ID from users-service

  // Informations de base
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),

  // Contact
  phoneNumber: varchar('phone_number', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),

  // Adresse du siège social
  address: text('address').notNull(),
  city: varchar('city', { length: 100 }).notNull(),

  // Statut et licence
  isActive: boolean('is_active').notNull().default(true),
  kycStatus: actorKycStatusEnum('kyc_status').notNull().default('pending'),
  licenseNumber: varchar('license_number', { length: 100 }), // Numéro de licence transport
  invitationCode: varchar('invitation_code', { length: 32 }),

  // Métadonnées additionnelles (JSONB pour flexibilité)
  metadata: jsonb('metadata'),
  // Exemple: { "services": ["inter-ville", "intra-ville"], "notes": "..." }

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Agency = typeof agencies.$inferSelect;
export type NewAgency = typeof agencies.$inferInsert;
