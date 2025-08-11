import { pgTable, uuid, varchar, text, pgEnum, timestamp, decimal } from 'drizzle-orm/pg-core';

export const packageStatusEnum = pgEnum('package_status', [
  'CREATED',
  'DEPOSITED', 
  'IN_TRANSIT',
  'DELIVERED',
  'RETURNED'
]);

export const packages = pgTable('packages', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 100 }).notNull().unique(), // unique tracking code
  orderId: varchar('order_id', { length: 255 }).notNull(), // refs order from escrow-sales
  sellerId: varchar('seller_id', { length: 255 }).notNull(), // refs user from user-service
  buyerId: varchar('buyer_id', { length: 255 }).notNull(), // refs user from user-service
  weight: decimal('weight', { precision: 8, scale: 2 }).notNull(), // kg
  height: decimal('height', { precision: 8, scale: 2 }).notNull(), // cm
  width: decimal('width', { precision: 8, scale: 2 }).notNull(), // cm
  description: text('description'),
  qrCodePath: varchar('qr_code_path', { length: 500 }), // generated QR image path
  status: packageStatusEnum('status').notNull().default('CREATED'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Package = typeof packages.$inferSelect;
export type NewPackage = typeof packages.$inferInsert;