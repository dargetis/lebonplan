import { pgTable, uuid, varchar, timestamp, text, pgEnum } from 'drizzle-orm/pg-core';

export const shipmentStatusEnum = pgEnum('shipment_status', [
  'pending',
  'picked_up',
  'in_transit',
  'delivered',
  'failed',
  'returned'
]);

export const shipments = pgTable('shipments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull(),
  userId: uuid('user_id').notNull(),
  trackingNumber: varchar('tracking_number', { length: 255 }),
  status: shipmentStatusEnum('status').notNull().default('pending'),
  carrierName: varchar('carrier_name', { length: 100 }),
  shippingAddress: text('shipping_address').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deliveredAt: timestamp('delivered_at'),
});

export type Shipment = typeof shipments.$inferSelect;
export type NewShipment = typeof shipments.$inferInsert;