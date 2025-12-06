import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { eq, and, desc, SQL } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { addresses, NewAddress, Address } from '../database/schema';

@Injectable()
export class AddressRepository {
    constructor(
        @Inject(DrizzleAsyncProvider)
        private readonly db: NodePgDatabase<typeof schema>
    ) { }

    async create(addressData: NewAddress): Promise<Address> {
        const [newAddress] = await this.db
            .insert(addresses)
            .values(addressData)
            .returning();
        return newAddress;
    }

    async findById(id: string): Promise<Address | null> {
        const [addressFound] = await this.db
            .select()
            .from(addresses)
            .where(eq(addresses.id, id))
            .limit(1);
        return addressFound || null;
    }

    async findMany(filters: {
        userId?: string;
        isDefault?: boolean;
        city?: string;
    }): Promise<Address[]> {
        const conditions: SQL[] = [];

        if (filters.userId) {
            conditions.push(eq(addresses.userId, filters.userId));
        }

        if (filters.isDefault !== undefined) {
            conditions.push(eq(addresses.isDefault, filters.isDefault));
        }

        if (filters.city) {
            conditions.push(eq(addresses.city, filters.city));
        }

        const query = this.db
            .select()
            .from(addresses);

        if (conditions.length > 0) {
            query.where(and(...conditions));
        }

        return await query.orderBy(desc(addresses.createdAt));
    }

    async findByUserId(userId: string): Promise<Address[]> {
        return await this.db
            .select()
            .from(addresses)
            .where(eq(addresses.userId, userId))
            .orderBy(desc(addresses.createdAt));
    }

    async findDefaultByUserId(userId: string): Promise<Address | null> {
        const [addressFound] = await this.db
            .select()
            .from(addresses)
            .where(and(
                eq(addresses.userId, userId),
                eq(addresses.isDefault, true)
            ))
            .limit(1);
        return addressFound || null;
    }

    async update(id: string, data: Partial<Omit<Address, 'id' | 'createdAt'>>): Promise<Address | null> {
        const [updated] = await this.db
            .update(addresses)
            .set({
                ...data,
                updatedAt: new Date()
            } as any)
            .where(eq(addresses.id, id))
            .returning();
        return updated || null;
    }

    async updateIsDefaultForUser(userId: string, isDefault: boolean): Promise<void> {
        await this.db
            .update(addresses)
            .set({
                isDefault: false,
                updatedAt: new Date()
            })
            .where(eq(addresses.userId, userId));
    }

    async delete(id: string): Promise<boolean> {
        const result = await this.db
            .delete(addresses)
            .where(eq(addresses.id, id))
            .returning();
        return result.length > 0;
    }
}



