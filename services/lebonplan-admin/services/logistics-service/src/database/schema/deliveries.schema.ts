import { pgTable, uuid, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { packages } from './packages.schema';
import { transporters } from './transporters.schema';
import { relayPoints } from './relay-points.schema';

export const deliveryStatusEnum = pgEnum('delivery_status', [
  'pending',
  'in_progress',
  'completed',
  'failed',
  'cancelled'
]);

export const deliveries = pgTable('deliveries', {
  id: uuid('id').primaryKey().defaultRandom(),
  packageId: uuid('package_id').notNull().references(() => packages.id, { onDelete: 'cascade' }),
  
  // Étape courante dans la LinkedList
  currentStepId: uuid('current_step_id'), // Sera référencé après création delivery_steps
  
  // Transporteur principal (peut être changé)
  transporterId: uuid('transporter_id').references(() => transporters.id),
  
  // État global de la delivery
  status: deliveryStatusEnum('status').notNull().default('pending'),
  
  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  startedAt: timestamp('started_at'),
  estimatedEnd: timestamp('estimated_end'),
  completedAt: timestamp('completed_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Delivery = typeof deliveries.$inferSelect;
export type NewDelivery = typeof deliveries.$inferInsert;