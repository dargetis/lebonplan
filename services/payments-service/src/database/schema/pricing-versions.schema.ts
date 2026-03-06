import { pgTable, uuid, varchar, integer, timestamp, pgEnum, jsonb, index, unique } from 'drizzle-orm/pg-core';

export const pricingFamilyEnum = pgEnum('pricing_family', [
  'ANNOUNCEMENT_PRICING',
  'PAYMENT_PROVIDER_PRICING',
  'TRANSPORTER_PRICING',
  'RELAY_POINT_PRICING',
  'AGENCY_ROUTE_PRICING',
  'PAYOUT_PROVIDER_PRICING',
]);

export const pricingScopeTypeEnum = pgEnum('pricing_scope_type', [
  'GLOBAL',
  'AGENCY',
]);

export const pricingVersionStatusEnum = pgEnum('pricing_version_status', [
  'DRAFT',
  'PUBLISHED',
  'ARCHIVED',
]);

export const pricingVersions = pgTable(
  'pricing_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    family: pricingFamilyEnum('family').notNull(),
    scopeType: pricingScopeTypeEnum('scope_type').notNull(),
    scopeId: uuid('scope_id'),
    version: integer('version').notNull(),
    status: pricingVersionStatusEnum('status').notNull().default('DRAFT'),
    rules: jsonb('rules').notNull(),
    createdBy: varchar('created_by', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedBy: varchar('updated_by', { length: 255 }).notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    publishedAt: timestamp('published_at'),
    publishedBy: varchar('published_by', { length: 255 }),
  },
  (table) => [
    unique('pricing_versions_family_scope_version_unique').on(
      table.family,
      table.scopeType,
      table.scopeId,
      table.version,
    ),
    index('pricing_versions_lookup_idx').on(
      table.family,
      table.scopeType,
      table.scopeId,
      table.status,
      table.version,
    ),
  ],
);

export type PricingVersion = typeof pricingVersions.$inferSelect;
export type NewPricingVersion = typeof pricingVersions.$inferInsert;
