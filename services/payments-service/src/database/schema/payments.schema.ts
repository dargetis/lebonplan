import { pgTable, uuid, varchar, integer, timestamp, text, jsonb, pgEnum, check, index, unique } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'processing',
  'completed',
  'failed',
  'cancelled'
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'orange_money',
  'mtn_momo'
]);

export const payments = pgTable(
  'payments', 
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reference: varchar('reference', { length: 20 }).notNull().unique(), // Payment reference for external APIs (format: LBP-DDMMYY-XXXXXXXXX)
    orderId: varchar('order_id', { length: 255 }).notNull(), // Reference to orders-service (no FK - external microservice)
    userId: varchar('user_id', { length: 255 }).notNull(), // Reference to users-service (no FK - external microservice)
    amount: integer('amount').notNull(), // Amount in centimes/cents to avoid decimal precision issues
    currency: varchar('currency', { length: 3 }).notNull().default('XAF'),
    phoneNumber: varchar('phone_number', { length: 32 }).notNull(),
    paymentMethod: paymentMethodEnum('payment_method').notNull(),
    attemptCount: integer('attempt_count').notNull().default(1),
    externalPaymentId: varchar('external_payment_id', { length: 255 }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    status: paymentStatusEnum('status').notNull().default('pending'),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    check('positive_amount', sql`${table.amount} > 0`),
    index('idx_payments_reference').on(table.reference), // Fast lookup by payment reference
    index('idx_payments_order_id').on(table.orderId),
    index('idx_payments_user_status').on(table.userId, table.status),
    index('idx_payments_external_id').on(table.externalPaymentId),
    index('idx_payments_created_at').on(table.createdAt.desc()),
  ]
);

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
