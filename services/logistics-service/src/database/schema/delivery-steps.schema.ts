import { pgTable, uuid, varchar, text, pgEnum, timestamp, boolean, integer, jsonb } from 'drizzle-orm/pg-core';
import { deliveries } from './deliveries.schema';
import { relayPoints } from './relay-points.schema';

export const stepStatusEnum = pgEnum('step_status', [
  'pending',
  'active',
  'completed',
  'failed',
  'skipped'
]);

export const handlerTypeEnum = pgEnum('handler_type', [
  'SELLER',
  'BUYER',
  'TRANSPORTER',
  'RELAY_POINT'
]);

export const stepPaidByEnum = pgEnum('step_paid_by', [
  'BUYER',
  'SELLER',
  'FREE'
]);

export const deliverySteps = pgTable('delivery_steps', {
  id: uuid('id').primaryKey().defaultRandom(),
  deliveryId: uuid('delivery_id').notNull().references(() => deliveries.id, { onDelete: 'cascade' }),

  // Pure LinkedList navigation
  previousStepId: uuid('previous_step_id').references(() => deliverySteps.id),
  nextStepId: uuid('next_step_id').references(() => deliverySteps.id),

  // Acteurs de la transition
  handlerType: handlerTypeEnum('handler_type').notNull(),
  handlerId: varchar('handler_id', { length: 255 }).notNull(), // SELLER/BUYER: User ID, TRANSPORTER: transporter.id, RELAY_POINT: relay_point.id
  recipientType: handlerTypeEnum('recipient_type').notNull(),
  recipientId: varchar('recipient_id', { length: 255 }).notNull(), // SELLER/BUYER: User ID, TRANSPORTER: transporter.id, RELAY_POINT: relay_point.id

  // Métadonnées étape
  isMandatory: boolean('is_mandatory').notNull().default(false),
  description: text('description'),
  relayPointId: uuid('relay_point_id').references(() => relayPoints.id),
  customLocation: text('custom_location'),
  priceFcfa: integer('price_fcfa').notNull().default(0),
  paidBy: stepPaidByEnum('paid_by').notNull().default('FREE'),
  pricingRefs: jsonb('pricing_refs').$type<Array<Record<string, unknown>>>().notNull().default([]),

  // État de l'étape
  status: stepStatusEnum('status').notNull().default('pending'),

  // Données de suivi
  location: text('location'),
  coordinates: varchar('coordinates', { length: 100 }),
  notes: text('notes'),
  imageUrl: text('image_url'),
  signature: text('signature'),

  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
});

export type DeliveryStep = typeof deliverySteps.$inferSelect;
export type NewDeliveryStep = typeof deliverySteps.$inferInsert;
