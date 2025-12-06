import { pgTable, uuid, varchar, text, decimal, pgEnum, integer, timestamp, jsonb, boolean, index } from 'drizzle-orm/pg-core';

export const addressSourceEnum = pgEnum('address_source', [
    'google_place',
    'gps'
]);

export const addresses = pgTable('addresses', {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: varchar('user_id', { length: 255 }).notNull(), // Reference to users-service
    label: varchar('label', { length: 255 }).notNull(), // e.g., "Maison", "Bureau", "Adresse par défaut"
    formattedAddress: text('formatted_address').notNull(), // Raw address from Google, standardized format
    displayAddress: text('display_address').notNull(), // Human-readable address, can be customized
    isCustomDisplayAddress: boolean('is_custom_display_address').notNull().default(false), // true if user modified displayAddress
    latitude: decimal('latitude', { precision: 10, scale: 8 }).notNull(), // GPS coordinate
    longitude: decimal('longitude', { precision: 11, scale: 8 }).notNull(), // GPS coordinate
    city: varchar('city', { length: 100 }).notNull(), // City extracted from address components
    country: varchar('country', { length: 100 }).notNull(), // Country extracted from address components
    district: varchar('district', { length: 100 }), // Neighborhood/district if available
    googlePlaceId: varchar('google_place_id', { length: 255 }).notNull(), // Unique Google Place identifier, required
    addressComponents: jsonb('address_components').notNull(), // Raw Google Places API data for future reference
    isDefault: boolean('is_default').notNull().default(false), // Default address for the user
    accuracy: integer('accuracy'), // Accuracy in meters, for GPS addresses
    source: addressSourceEnum('source').notNull(), // Origin of the address
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
    userIdIdx: index('addresses_user_id_idx').on(table.userId),
    cityIdx: index('addresses_city_idx').on(table.city),
    userIdIsDefaultIdx: index('addresses_user_id_is_default_idx').on(table.userId, table.isDefault),
}));

export type Address = typeof addresses.$inferSelect;
export type NewAddress = typeof addresses.$inferInsert;



