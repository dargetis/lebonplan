import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { paymentMethodEnum } from './payments.schema';
import { ownerTypeEnum, walletCurrencyEnum } from './finance-shared.schema';

export const cashoutStatusEnum = pgEnum('cashout_status', [
  'requested',
  'processing',
  'completed',
  'failed',
  'cancelled',
]);

export const cashouts = pgTable(
  'cashouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reference: varchar('reference', { length: 32 }).notNull().unique(),
    ownerType: ownerTypeEnum('owner_type').notNull(),
    ownerId: varchar('owner_id', { length: 255 }).notNull(),
    cashoutMethod: paymentMethodEnum('cashout_method').notNull(),
    phoneNumber: varchar('phone_number', { length: 32 }).notNull(),
    amount: integer('amount').notNull(),
    feeAmount: integer('fee_amount').notNull().default(0),
    netAmount: integer('net_amount').notNull(),
    currency: walletCurrencyEnum('currency').notNull().default('XAF'),
    externalCashoutId: varchar('external_cashout_id', { length: 255 }),
    transactionId: varchar('transaction_id', { length: 255 }),
    status: cashoutStatusEnum('status').notNull().default('requested'),
    description: text('description'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    failureReason: text('failure_reason'),
    requestedAt: timestamp('requested_at').defaultNow().notNull(),
    processedAt: timestamp('processed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    check('positive_cashout_amount', sql`${table.amount} > 0`),
    check('non_negative_cashout_fee', sql`${table.feeAmount} >= 0`),
    check('positive_cashout_net_amount', sql`${table.netAmount} >= 0`),
    unique('cashouts_external_id_unique').on(table.cashoutMethod, table.externalCashoutId),
    index('idx_cashouts_owner_status').on(table.ownerType, table.ownerId, table.status),
    index('idx_cashouts_reference').on(table.reference),
    index('idx_cashouts_method').on(table.cashoutMethod, table.status),
  ],
);

export type Cashout = typeof cashouts.$inferSelect;
export type NewCashout = typeof cashouts.$inferInsert;
