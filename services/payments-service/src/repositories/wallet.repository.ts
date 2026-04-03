import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { Wallet, wallets } from '../database/schema/wallets.schema';

type WalletOwnerType = Wallet['ownerType'];

@Injectable()
export class WalletRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
  ) {}

  async findByOwner(
    ownerType: WalletOwnerType,
    ownerId: string,
    currency: Wallet['currency'] = 'XAF',
  ): Promise<Wallet | null> {
    const [wallet] = await this.db
      .select()
      .from(wallets)
      .where(and(eq(wallets.ownerType, ownerType), eq(wallets.ownerId, ownerId), eq(wallets.currency, currency)))
      .limit(1);

    return wallet ?? null;
  }

  async ensureWalletInTransaction(
    tx: NodePgDatabase,
    ownerType: WalletOwnerType,
    ownerId: string,
    currency: Wallet['currency'] = 'XAF',
  ): Promise<Wallet> {
    await tx
      .insert(wallets)
      .values({
        ownerType,
        ownerId,
        currency,
        updatedAt: new Date(),
      })
      .onConflictDoNothing({
        target: [wallets.ownerType, wallets.ownerId, wallets.currency],
      });

    const [wallet] = await tx
      .select()
      .from(wallets)
      .where(and(eq(wallets.ownerType, ownerType), eq(wallets.ownerId, ownerId), eq(wallets.currency, currency)))
      .limit(1);

    if (!wallet) {
      throw new Error(`Wallet not found after ensureWallet for ${ownerType}/${ownerId}/${currency}`);
    }

    return wallet;
  }

  async debitIfEnough(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
    },
  ): Promise<Wallet | null> {
    const [wallet] = await tx
      .update(wallets)
      .set({
        availableBalance: sql`${wallets.availableBalance} - ${input.amount}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(wallets.ownerType, input.ownerType),
          eq(wallets.ownerId, input.ownerId),
          eq(wallets.currency, input.currency),
          sql`${wallets.availableBalance} >= ${input.amount}`,
        ),
      )
      .returning();

    return wallet ?? null;
  }

  async debitAvailable(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
    },
  ): Promise<Wallet> {
    const [wallet] = await tx
      .update(wallets)
      .set({
        availableBalance: sql`${wallets.availableBalance} - ${input.amount}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(wallets.ownerType, input.ownerType),
          eq(wallets.ownerId, input.ownerId),
          eq(wallets.currency, input.currency),
        ),
      )
      .returning();

    if (!wallet) {
      throw new Error(`Wallet not found for available debit ${input.ownerType}/${input.ownerId}/${input.currency}`);
    }

    return wallet;
  }

  async creditAvailable(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
    },
  ): Promise<Wallet> {
    const [wallet] = await tx
      .update(wallets)
      .set({
        availableBalance: sql`${wallets.availableBalance} + ${input.amount}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(wallets.ownerType, input.ownerType),
          eq(wallets.ownerId, input.ownerId),
          eq(wallets.currency, input.currency),
        ),
      )
      .returning();

    if (!wallet) {
      throw new Error(`Wallet not found for available credit ${input.ownerType}/${input.ownerId}/${input.currency}`);
    }

    return wallet;
  }

  async creditPending(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
    },
  ): Promise<Wallet> {
    const [wallet] = await tx
      .update(wallets)
      .set({
        pendingBalance: sql`${wallets.pendingBalance} + ${input.amount}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(wallets.ownerType, input.ownerType),
          eq(wallets.ownerId, input.ownerId),
          eq(wallets.currency, input.currency),
        ),
      )
      .returning();

    if (!wallet) {
      throw new Error(`Wallet not found for pending credit ${input.ownerType}/${input.ownerId}/${input.currency}`);
    }

    return wallet;
  }

  async releasePendingToAvailable(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
    },
  ): Promise<Wallet | null> {
    const [wallet] = await tx
      .update(wallets)
      .set({
        pendingBalance: sql`${wallets.pendingBalance} - ${input.amount}`,
        availableBalance: sql`${wallets.availableBalance} + ${input.amount}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(wallets.ownerType, input.ownerType),
          eq(wallets.ownerId, input.ownerId),
          eq(wallets.currency, input.currency),
          sql`${wallets.pendingBalance} >= ${input.amount}`,
        ),
      )
      .returning();

    return wallet ?? null;
  }

  async findById(tx: NodePgDatabase, walletId: string): Promise<Wallet | null> {
    const [wallet] = await tx.select().from(wallets).where(eq(wallets.id, walletId)).limit(1);
    return wallet ?? null;
  }

  async credit(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
    },
  ): Promise<Wallet> {
    return this.creditAvailable(tx, input);
  }

  async debitAvailableIfEnough(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
    },
  ): Promise<Wallet | null> {
    return this.debitIfEnough(tx, input);
  }

  async creditPendingOrAvailable(
    tx: NodePgDatabase,
    input: {
      ownerType: WalletOwnerType;
      ownerId: string;
      currency: Wallet['currency'];
      amount: number;
      availability: 'PENDING' | 'AVAILABLE';
    },
  ): Promise<Wallet> {
    if (input.availability === 'PENDING') {
      return this.creditPending(tx, input);
    }

    return this.creditAvailable(tx, input);
  }
}
