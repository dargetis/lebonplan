import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { LoggerService } from '@lebonplan/shared-logging';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { cashouts, Cashout } from '../database/schema/cashouts.schema';

@Injectable()
export class CashoutRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
    private readonly logger: LoggerService,
  ) {}

  async findByReference(reference: string): Promise<Cashout | null> {
    const [cashout] = await this.db
      .select()
      .from(cashouts)
      .where(eq(cashouts.reference, reference))
      .limit(1);

    return cashout ?? null;
  }

  async findByExternalCashoutId(externalCashoutId: string): Promise<Cashout | null> {
    const [cashout] = await this.db
      .select()
      .from(cashouts)
      .where(eq(cashouts.externalCashoutId, externalCashoutId))
      .limit(1);

    return cashout ?? null;
  }

  async findByTransactionId(transactionId: string): Promise<Cashout | null> {
    const [cashout] = await this.db
      .select()
      .from(cashouts)
      .where(eq(cashouts.transactionId, transactionId))
      .limit(1);

    return cashout ?? null;
  }

  async update(id: string, updateData: Partial<Cashout>): Promise<Cashout> {
    const [cashout] = await this.db
      .update(cashouts)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(cashouts.id, id))
      .returning();

    this.logger.info('Cashout record updated', {
      cashoutId: id,
      updatedFields: Object.keys(updateData),
    });

    if (!cashout) {
      throw new Error(`Cashout not found: ${id}`);
    }

    return cashout;
  }
}
