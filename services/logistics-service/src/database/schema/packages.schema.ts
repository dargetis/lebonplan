import { pgTable, uuid, varchar, text, pgEnum, timestamp, integer } from 'drizzle-orm/pg-core';
import { relayPoints } from './relay-points.schema';

export const packageStatusEnum = pgEnum('package_status', [
  'CREATED',
  'DELIVERED',
  'RETURNED'
]);

export const packages = pgTable('packages', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 100 }).notNull().unique(), // unique tracking code
  orderId: varchar('order_id', { length: 255 }).notNull(), // refs order from escrow-sales
  sellerId: varchar('seller_id', { length: 255 }).notNull(), // refs user from user-service
  buyerId: varchar('buyer_id', { length: 255 }).notNull(), // refs user from user-service
  initialRelayPointId: uuid('initial_relay_point_id').references(() => relayPoints.id), // FK vers relay_points (choisi par vendeur lors initiation)
  finalRelayPointId: uuid('final_relay_point_id').references(() => relayPoints.id), // FK vers relay_points (choisi par acheteur)
  weightGrams: integer('weight_grams').notNull(), // poids en grammes
  heightCm: integer('height_cm').notNull(), // hauteur en cm
  widthCm: integer('width_cm').notNull(), // largeur en cm
  depositCity: varchar('deposit_city', { length: 100 }).notNull().default(''), // ex: "cm:douala"
  description: text('description'),
  qrCodePath: varchar('qr_code_path', { length: 500 }), // generated QR image path
  status: packageStatusEnum('status').notNull().default('CREATED'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Package = typeof packages.$inferSelect;
export type NewPackage = typeof packages.$inferInsert;
