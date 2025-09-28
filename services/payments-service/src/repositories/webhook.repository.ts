import { Injectable, Inject } from '@nestjs/common';
import { eq, desc } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { webhooks, type Webhook, type NewWebhook } from '../database/schema/webhooks.schema';
import * as schema from '../database/schema';

@Injectable()
export class WebhookRepositoryService {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) {}

  async create(data: NewWebhook): Promise<Webhook> {
    const [result] = await this.db
      .insert(webhooks)
      .values(data)
      .returning();
    return result;
  }

  async findById(id: string): Promise<Webhook | null> {
    const [result] = await this.db
      .select()
      .from(webhooks)
      .where(eq(webhooks.id, id))
      .limit(1);
    return result || null;
  }

  async findByPaymentReference(paymentReference: string): Promise<Webhook[]> {
    return await this.db
      .select()
      .from(webhooks)
      .where(eq(webhooks.paymentReference, paymentReference))
      .orderBy(desc(webhooks.receivedAt));
  }

  async findUnprocessed(): Promise<Webhook[]> {
    return await this.db
      .select()
      .from(webhooks)
      .where(eq(webhooks.processed, false))
      .orderBy(desc(webhooks.receivedAt));
  }

  async markAsProcessed(id: string, processingResult?: string): Promise<Webhook | null> {
    const [updated] = await this.db
      .update(webhooks)
      .set({
        processed: true,
        processedAt: new Date(),
        processingResult
      })
      .where(eq(webhooks.id, id))
      .returning();
    return updated || null;
  }

  async update(id: string, data: Partial<Webhook>): Promise<Webhook | null> {
    const [updated] = await this.db
      .update(webhooks)
      .set(data)
      .where(eq(webhooks.id, id))
      .returning();
    return updated || null;
  }

  async markAsValid(id: string, isValid: boolean): Promise<Webhook | null> {
    const [updated] = await this.db
      .update(webhooks)
      .set({ isValid })
      .where(eq(webhooks.id, id))
      .returning();
    return updated || null;
  }
}