import { pgTable, uuid, varchar, text, pgEnum, timestamp } from 'drizzle-orm/pg-core';
import { relayPoints } from './relay-points.schema';
import { transporters } from './transporters.schema';

export const packageStatusEnum = pgEnum('package_status', [
  'created',
  'ready_for_pickup',
  'picked_up',
  'in_transit',
  'at_relay_point',
  'out_for_delivery',
  'delivered',
  'failed_delivery',
  'returned',
  'lost'
]);

export const packages = pgTable('packages', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull(),
  sellerId: uuid('seller_id').notNull(),
  buyerId: uuid('buyer_id').notNull(),
  code: varchar('code', { length: 100 }).notNull().unique(), // Generated unique identifier
  trackingCode: varchar('tracking_code', { length: 255 }).notNull().unique(),
  qrCodeUrl: text('qr_code_url'),
  status: packageStatusEnum('status').notNull().default('created'),
  relayPointFromId: uuid('relay_point_from_id').references(() => relayPoints.id),
  relayPointToId: uuid('relay_point_to_id').references(() => relayPoints.id),
  transporterId: uuid('transporter_id').references(() => transporters.id),
  senderName: varchar('sender_name', { length: 255 }),
  senderPhone: varchar('sender_phone', { length: 20 }),
  recipientName: varchar('recipient_name', { length: 255 }).notNull(),
  recipientPhone: varchar('recipient_phone', { length: 20 }).notNull(),
  weight: varchar('weight', { length: 50 }),
  height: varchar('height', { length: 50 }),
  width: varchar('width', { length: 50 }),
  description: text('description'),
  specialInstructions: text('special_instructions'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deliveredAt: timestamp('delivered_at'),
});

export type Package = typeof packages.$inferSelect;
export type NewPackage = typeof packages.$inferInsert;