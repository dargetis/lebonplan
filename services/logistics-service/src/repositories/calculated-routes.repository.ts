import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, and, lt, gt, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { calculatedRoutes, NewCalculatedRoute, CalculatedRoute } from '../database/schema';

@Injectable()
export class CalculatedRoutesRepository {
    constructor(
        @Inject(DrizzleAsyncProvider)
        private readonly db: NodePgDatabase<typeof schema>
    ) { }

    async create(routeData: NewCalculatedRoute): Promise<CalculatedRoute> {
        const [newRoute] = await this.db
            .insert(calculatedRoutes)
            .values(routeData)
            .returning();
        return newRoute;
    }

    async findById(id: string): Promise<CalculatedRoute | null> {
        const [route] = await this.db
            .select()
            .from(calculatedRoutes)
            .where(eq(calculatedRoutes.id, id))
            .limit(1);
        return route || null;
    }

    async findBySessionId(sessionId: string): Promise<CalculatedRoute | null> {
        const [route] = await this.db
            .select()
            .from(calculatedRoutes)
            .where(
                and(
                    eq(calculatedRoutes.sessionId, sessionId),
                    sql`${calculatedRoutes.expiresAt} > now()`
                )
            )
            .limit(1);
        return route || null;
    }

    async deleteExpired(): Promise<number> {
        // ✅ NE PAS supprimer les routes liées à une commande (orderId IS NOT NULL)
        // Ces routes sont nécessaires pour initiateDelivery et le calcul de coût
        const result = await this.db
            .delete(calculatedRoutes)
            .where(
                and(
                    lt(calculatedRoutes.expiresAt, sql`now()`),
                    sql`${calculatedRoutes.orderId} IS NULL` // Exclure les routes avec orderId
                )
            )
            .returning();
        return result.length;
    }

    async deleteById(id: string): Promise<boolean> {
        const result = await this.db
            .delete(calculatedRoutes)
            .where(eq(calculatedRoutes.id, id))
            .returning();
        return result.length > 0;
    }

    /**
     * Find calculated routes by orderId
     * Used in initiateDelivery to retrieve routes even if expired (protected by orderId)
     */
    async findByOrderId(orderId: string): Promise<CalculatedRoute | null> {
        const [result] = await this.db
            .select()
            .from(calculatedRoutes)
            .where(eq(calculatedRoutes.orderId, orderId))
            .limit(1);
        return result || null;
    }

    /**
     * Update calculated routes with orderId when payment is confirmed
     * This protects the route from expiration cleanup
     */
    async attachOrderSelection(
        calculatedRoutesId: string,
        orderId: string,
        selectedRoutes: Array<{ sellerId: string; depositCity: string; routeId: string }>
    ): Promise<boolean> {
        const [updated] = await this.db
            .update(calculatedRoutes)
            .set({ orderId, selectedRoutes })
            .where(eq(calculatedRoutes.id, calculatedRoutesId))
            .returning();
        return updated !== undefined;
    }

    /**
     * Count protected routes (expired but with orderId)
     * Used for monitoring/logging purposes
     */
    async countProtected(): Promise<number> {
        const result = await this.db
            .select({ count: sql<number>`count(*)` })
            .from(calculatedRoutes)
            .where(
                and(
                    lt(calculatedRoutes.expiresAt, sql`now()`),
                    sql`${calculatedRoutes.orderId} IS NOT NULL`
                )
            );
        return Number(result[0]?.count || 0);
    }
}
