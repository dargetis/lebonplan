import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import {
  NewTransactionRecord,
  TransactionRecord,
  transactions,
} from '../database/schema/transactions.schema';

type WalletOwnerType = TransactionRecord['ownerType'];

@Injectable()
export class TransactionRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
  ) {}

  async listByOwner(
    ownerType: WalletOwnerType,
    ownerId: string,
    limit = 20,
    offset = 0,
  ): Promise<TransactionRecord[]> {
    return this.db
      .select()
      .from(transactions)
      .where(and(eq(transactions.ownerType, ownerType), eq(transactions.ownerId, ownerId)))
      .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async countByOwner(ownerType: WalletOwnerType, ownerId: string): Promise<number> {
    const [result] = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(and(eq(transactions.ownerType, ownerType), eq(transactions.ownerId, ownerId)));

    return Number(result?.count ?? 0);
  }

  async findByReference(
    ownerType: WalletOwnerType,
    ownerId: string,
    referenceType: string,
    referenceId: string,
    type: string,
  ): Promise<TransactionRecord | null> {
    const [transaction] = await this.db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.ownerType, ownerType),
          eq(transactions.ownerId, ownerId),
          eq(transactions.referenceType, referenceType),
          eq(transactions.referenceId, referenceId),
          eq(transactions.type, type),
        ),
      )
      .limit(1);

    return transaction ?? null;
  }

  async createMany(tx: NodePgDatabase, payloads: NewTransactionRecord[]): Promise<TransactionRecord[]> {
    return tx
      .insert(transactions)
      .values(
        payloads.map((payload) => ({
          ...payload,
          updatedAt: new Date(),
        })),
      )
      .returning();
  }

  async updateStatusByReference(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      referenceType: string;
      referenceId: string;
      type: string;
      status: TransactionRecord['status'];
    },
  ): Promise<TransactionRecord | null> {
    const [transaction] = await tx
      .update(transactions)
      .set({
        status: input.status,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(transactions.ownerType, input.ownerType),
          eq(transactions.ownerId, input.ownerId),
          eq(transactions.referenceType, input.referenceType),
          eq(transactions.referenceId, input.referenceId),
          eq(transactions.type, input.type),
        ),
      )
      .returning();

    return transaction ?? null;
  }

  async listPendingSettlementTransactionsByDelivery(
    deliveryId: string,
    ownerTypes: WalletOwnerType[],
  ): Promise<TransactionRecord[]> {
    if (ownerTypes.length === 0) {
      return [];
    }

    return this.db
      .select()
      .from(transactions)
      .where(
        and(
          inArray(transactions.ownerType, ownerTypes),
          eq(transactions.referenceType, 'delivery_step'),
          eq(transactions.status, 'pending'),
          sql`${transactions.metadata}->>'deliveryId' = ${deliveryId}`,
        ),
      )
      .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt));
  }
}
