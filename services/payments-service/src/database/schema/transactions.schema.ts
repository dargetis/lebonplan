import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  timestamp,
  unique,
  uuid,
  varchar,
  integer,
} from 'drizzle-orm/pg-core';
import { ownerTypeEnum, walletCurrencyEnum } from './finance-shared.schema';

export const transactionDirectionEnum = pgEnum('wallet_transaction_direction', ['IN', 'OUT']);
export const transactionStatusEnum = pgEnum('wallet_transaction_status', [
  'pending',
  'completed',
  'failed',
  'cancelled',
]);

export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerType: ownerTypeEnum('owner_type').notNull(),
    ownerId: varchar('owner_id', { length: 255 }).notNull(),
    currency: walletCurrencyEnum('currency').notNull().default('XAF'),
    direction: transactionDirectionEnum('direction').notNull(),
    amount: integer('amount').notNull(),
    type: varchar('type', { length: 100 }).notNull(),
    status: transactionStatusEnum('status').notNull().default('pending'),
    label: varchar('label', { length: 255 }).notNull(),
    balanceAfter: integer('balance_after').notNull().default(0),
    fromWalletId: uuid('from_wallet_id'),
    toWalletId: uuid('to_wallet_id'),
    referenceType: varchar('reference_type', { length: 100 }).notNull(),
    referenceId: varchar('reference_id', { length: 255 }).notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    occurredAt: timestamp('occurred_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    unique('transactions_reference_unique').on(
      table.ownerType,
      table.ownerId,
      table.referenceType,
      table.referenceId,
      table.type,
    ),
    index('idx_transactions_owner_occurred').on(table.ownerType, table.ownerId, table.occurredAt),
    index('idx_transactions_reference').on(table.referenceType, table.referenceId),
    index('idx_transactions_flow').on(table.fromWalletId, table.toWalletId),
  ],
);

export type TransactionRecord = typeof transactions.$inferSelect;
export type NewTransactionRecord = typeof transactions.$inferInsert;
