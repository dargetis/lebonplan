import {
  index,
  integer,
  pgTable,
  primaryKey,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { ownerTypeEnum, walletCurrencyEnum } from './finance-shared.schema';

export const wallets = pgTable(
  'wallets',
  {
    id: uuid('id').defaultRandom().notNull(),
    ownerType: ownerTypeEnum('owner_type').notNull(),
    ownerId: varchar('owner_id', { length: 255 }).notNull(),
    currency: walletCurrencyEnum('currency').notNull().default('XAF'),
    availableBalance: integer('available_balance').notNull().default(0),
    pendingBalance: integer('pending_balance').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerType, table.ownerId, table.currency] }),
    unique('wallets_id_unique').on(table.id),
    index('idx_wallets_owner').on(table.ownerType, table.ownerId),
  ],
);

export type Wallet = typeof wallets.$inferSelect;
export type NewWallet = typeof wallets.$inferInsert;
