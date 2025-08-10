import { pgTable, uuid, varchar, text, decimal, pgEnum, boolean, timestamp } from 'drizzle-orm/pg-core';

export const relayPointStatusEnum = pgEnum('relay_point_status', [
  'active',
  'inactive',
  'maintenance',
  'full'
]);

export const relayPoints = pgTable('relay_points', {
  id: uuid('id').primaryKey().defaultRandom(),
  representantId: uuid('representant_id').notNull(), // refers users service
  name: varchar('name', { length: 255 }).notNull(),
  address: text('address').notNull(),
  latitude: decimal('latitude', { precision: 10, scale: 8 }),
  longitude: decimal('longitude', { precision: 11, scale: 8 }),
  capacityWeight: varchar('capacity_weight', { length: 50 }).notNull(),
  capacityHeight: varchar('capacity_height', { length: 50 }).notNull(), 
  capacityWidth: varchar('capacity_width', { length: 50 }).notNull(),
  contactPerson: varchar('contact_person', { length: 255 }),
  contactPhone: varchar('contact_phone', { length: 20 }),
  contactEmail: varchar('contact_email', { length: 255 }),
  status: relayPointStatusEnum('status').notNull().default('active'),
  openingHours: text('opening_hours'),
  specialInstructions: text('special_instructions'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type RelayPoint = typeof relayPoints.$inferSelect;
export type NewRelayPoint = typeof relayPoints.$inferInsert;