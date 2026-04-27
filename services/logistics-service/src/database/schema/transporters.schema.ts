import { pgTable, uuid, varchar, text, integer, pgEnum, boolean, timestamp, jsonb } from 'drizzle-orm/pg-core';

export const transporterTypeEnum = pgEnum('transporter_type', [
  'TAXI',
  'MOTO',
  'VELO',
  'CARGO',
  'BUS',
  'CAMION'
]);

export const transporterStatusEnum = pgEnum('transporter_status', [
  'ENCOURSE',
  'LIBRE'
]);

export const actorKycStatusEnum = pgEnum('actor_kyc_status', [
  'pending',
  'approved',
  'rejected',
  'exempt',
]);

export const transporters = pgTable('transporters', {
  id: uuid('id').primaryKey().defaultRandom(),
  representantId: varchar('representant_id', { length: 255 }).notNull(), // User ID from users-service  
  name: varchar('name', { length: 255 }).notNull(),
  type: transporterTypeEnum('type').notNull(),
  capacityWeightGrams: integer('capacity_weight_grams').notNull(),
  capacityHeightCm: integer('capacity_height_cm').notNull(),
  capacityWidthCm: integer('capacity_width_cm').notNull(),
  zones: jsonb('zones').$type<string[]>().notNull().default([]),
  phoneNumber: varchar('phone_number', { length: 20 }),
  email: varchar('email', { length: 255 }),
  licenseNumber: varchar('license_number', { length: 100 }),
  vehicleInfo: text('vehicle_info'),
  status: transporterStatusEnum('status').notNull().default('LIBRE'),
  kycStatus: actorKycStatusEnum('kyc_status').notNull().default('pending'),
  currentLocation: text('current_location'),
  isAvailable: boolean('is_available').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Transporter = typeof transporters.$inferSelect;
export type NewTransporter = typeof transporters.$inferInsert;
