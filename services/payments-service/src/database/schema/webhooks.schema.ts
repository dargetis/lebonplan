import { pgTable, uuid, varchar, text, timestamp, boolean, unique, index } from 'drizzle-orm/pg-core';
import { payments } from './payments.schema';

export const webhooks = pgTable(
  'webhooks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: varchar('provider', { length: 50 }).notNull(), // y-note, orange, momo, etc.
    eventType: varchar('event_type', { length: 100 }).notNull(),
    paymentReference: varchar('payment_reference', { length: 100 }).notNull(), // Reference du payment
    rawPayload: text('raw_payload').notNull(), // Raw webhook JSON
    signature: varchar('signature', { length: 500 }), // Security token crypté
    isValid: boolean('is_valid').default(false),
    processed: boolean('processed').default(false),
    processingResult: text('processing_result'), // JSON du résultat final (succès ou échec)
    receivedAt: timestamp('received_at').defaultNow().notNull(),
    processedAt: timestamp('processed_at'),
  },
  (table) => [
    unique('webhook_idempotency').on(table.provider, table.signature, table.paymentReference),
    index('idx_webhooks_processing').on(table.processed, table.receivedAt),
    index('idx_webhooks_payment_ref').on(table.paymentReference),
  ]
);

export type Webhook = typeof webhooks.$inferSelect;
export type NewWebhook = typeof webhooks.$inferInsert;