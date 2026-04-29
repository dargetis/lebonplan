import { pgTable, uuid, varchar, text, timestamp, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core';

export const calculatedRoutes = pgTable('calculated_routes', {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: varchar('session_id', { length: 255 }).notNull(), // Obligatoire
    announceIds: jsonb('announce_ids').notNull().$type<string[]>(), // Array of announcement IDs
    buyerAddressId: varchar('buyer_address_id', { length: 255 }).notNull(), // Reference to addresses table
    buyerSelectedRelayPointId: uuid('buyer_selected_relay_point_id').notNull(), // Reference to relay_points table
    routes: jsonb('routes').notNull().$type<Array<{
        routeId: string;
        sellerId: string;
        depositCity: string;
        steps: any[];
        weightGrams: number;
        buyerPriceFCFA: number;
        sellerPriceFCFA: number;
        estimatedDays: number;
        metadata?: any;
    }>>(), // Array of calculated routes with routeId, sellerId, depositCity, prices, and metadata per seller deposit group
    selectedRoutes: jsonb('selected_routes').$type<Array<{
        sellerId: string;
        depositCity: string;
        routeId: string;
    }>>(),
    orderId: varchar('order_id', { length: 255 }), // NULLABLE - rempli quand paiement confirmé (protège la route de l'expiration)
    expiresAt: timestamp('expires_at').notNull(), // Expiration timestamp (1h after creation)
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
    idIdx: index('calculated_routes_id_idx').on(table.id),
    sessionIdIdx: index('calculated_routes_session_id_idx').on(table.sessionId),
    orderIdIdx: index('calculated_routes_order_id_idx').on(table.orderId),
}));

export type CalculatedRoute = typeof calculatedRoutes.$inferSelect;
export type NewCalculatedRoute = typeof calculatedRoutes.$inferInsert;
