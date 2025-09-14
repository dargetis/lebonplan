import { pgTable, uuid, varchar, text, timestamp, boolean, unique, index } from 'drizzle-orm/pg-core';
import { payments } from './payments.schema';

export const webhooks = pgTable(
  'webhooks', 
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: varchar('provider', { length: 50 }).notNull(), // y-note, orange, momo, etc.
    eventType: varchar('event_type', { length: 100 }).notNull(),
    paymentId: uuid('payment_id').references(() => payments.id),
    rawPayload: text('raw_payload').notNull(), // Raw webhook JSON
    signature: varchar('signature', { length: 500 }),
    isValid: boolean('is_valid').default(false),
    processed: boolean('processed').default(false),
    processingError: text('processing_error'),
    receivedAt: timestamp('received_at').defaultNow().notNull(),
    processedAt: timestamp('processed_at'),
  },
  (table) => [
    unique('webhook_idempotency').on(table.provider, table.signature, table.paymentId),
    index('idx_webhooks_processing').on(table.processed, table.receivedAt),
  ]
);

export type Webhook = typeof webhooks.$inferSelect;
export type NewWebhook = typeof webhooks.$inferInsert;