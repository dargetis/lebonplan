import { pgTable, uuid, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { packages } from './packages.schema';
import { transporters } from './transporters.schema';

export const deliveryStatusEnum = pgEnum('delivery_status', [
  'created',
  'assigned',
  'picked_up',
  'in_transit', 
  'at_relay_point',
  'out_for_delivery',
  'delivered',
  'failed',
  'returned',
  'cancelled'
]);

export const deliveries = pgTable('deliveries', {
  id: uuid('id').primaryKey().defaultRandom(),
  packageId: uuid('package_id').notNull().references(() => packages.id, { onDelete: 'cascade' }),
  transporterId: uuid('transporter_id').references(() => transporters.id),
  status: deliveryStatusEnum('status').notNull().default('created'),
  startedAt: timestamp('started_at'),
  estimatedEnd: timestamp('estimated_end'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Delivery = typeof deliveries.$inferSelect;
export type NewDelivery = typeof deliveries.$inferInsert;