import { pgTable, uuid, varchar, text, pgEnum, timestamp } from 'drizzle-orm/pg-core';
import { packages } from './packages.schema';

export const stepTypeEnum = pgEnum('step_type', [
  'created',
  'picked_up',
  'arrived_at_relay',
  'departed_from_relay',
  'in_transit',
  'out_for_delivery',
  'delivery_attempted',
  'delivered',
  'failed',
  'returned',
  'exception'
]);

export const deliverySteps = pgTable('delivery_steps', {
  id: uuid('id').primaryKey().defaultRandom(),
  packageId: uuid('package_id').notNull().references(() => packages.id, { onDelete: 'cascade' }),
  stepType: stepTypeEnum('step_type').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
  responsibleId: uuid('responsible_id'),
  responsibleType: varchar('responsible_type', { length: 50 }),
  location: text('location'),
  coordinates: varchar('coordinates', { length: 100 }),
  notes: text('notes'),
  imageUrl: text('image_url'),
  signature: text('signature'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type DeliveryStep = typeof deliverySteps.$inferSelect;
export type NewDeliveryStep = typeof deliverySteps.$inferInsert;