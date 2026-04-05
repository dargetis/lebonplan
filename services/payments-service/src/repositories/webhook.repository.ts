import { Injectable, Inject } from '@nestjs/common';
import { eq, desc, and, isNotNull } from 'drizzle-orm';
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
      .onConflictDoNothing({ target: [webhooks.provider, webhooks.signature, webhooks.paymentReference] })
      .returning();

    // Doublon idempotent — retourner le webhook existant
    if (!result) {
      const [existing] = await this.db
        .select()
        .from(webhooks)
        .where(
          and(
            eq(webhooks.provider, data.provider),
            eq(webhooks.signature, data.signature!),
            eq(webhooks.paymentReference, data.paymentReference!)
          )
        )
        .limit(1);
      return existing;
    }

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

  async findBySignatureAndReference(signature: string, paymentReference: string, provider: string): Promise<Webhook | null> {
    const [result] = await this.db
      .select()
      .from(webhooks)
      .where(
        and(
          eq(webhooks.signature, signature),
          eq(webhooks.paymentReference, paymentReference),
          eq(webhooks.provider, provider)
        )
      )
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