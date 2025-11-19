import { pgTable, uuid, varchar, text, timestamp, boolean, integer } from 'drizzle-orm/pg-core';

/**
 * Settings système avec hiérarchie de configuration
 * Ordre de priorité: DB (priority DESC) → ENV → Default
 * Identique au pattern du payments-service (ConfigHierarchyService)
 */
export const settings = pgTable('settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  key: varchar('key', { length: 255 }).notNull().unique(),
  value: text('value').notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }).notNull().default('general'),
  isActive: boolean('is_active').notNull().default(true),
  priority: integer('priority').notNull().default(0), // Higher priority overrides lower
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Setting = typeof settings.$inferSelect;
export type NewSetting = typeof settings.$inferInsert;
