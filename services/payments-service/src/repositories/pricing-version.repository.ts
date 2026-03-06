import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, isNull, max } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { LoggerService } from '@lebonplan/shared-logging';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import {
  NewPricingVersion,
  pricingVersions,
  PricingVersion,
} from '../database/schema/pricing-versions.schema';
import { PricingFamily, PricingScopeType } from '../domain/pricing/pricing.types';

@Injectable()
export class PricingVersionRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
    private readonly logger: LoggerService,
  ) {}

  async create(input: NewPricingVersion): Promise<PricingVersion> {
    const [pricingVersion] = await this.db.insert(pricingVersions).values(input).returning();

    this.logger.info('Pricing revision created', {
      pricingVersionId: pricingVersion.id,
      family: pricingVersion.family,
      scopeType: pricingVersion.scopeType,
      scopeId: pricingVersion.scopeId,
      version: pricingVersion.version,
      status: pricingVersion.status,
    });

    return pricingVersion;
  }

  async findById(id: string): Promise<PricingVersion | null> {
    const [pricingVersion] = await this.db
      .select()
      .from(pricingVersions)
      .where(eq(pricingVersions.id, id))
      .limit(1);

    return pricingVersion ?? null;
  }

  async findLatestVersion(
    family: PricingFamily,
    scopeType: PricingScopeType,
    scopeId: string | null,
  ): Promise<number> {
    const [result] = await this.db
      .select({ value: max(pricingVersions.version) })
      .from(pricingVersions)
      .where(this.byScope(family, scopeType, scopeId));

    return result?.value ?? 0;
  }

  async findByScope(
    family: PricingFamily,
    scopeType: PricingScopeType,
    scopeId: string | null,
  ): Promise<PricingVersion[]> {
    return this.db
      .select()
      .from(pricingVersions)
      .where(this.byScope(family, scopeType, scopeId))
      .orderBy(
        desc(pricingVersions.status),
        desc(pricingVersions.publishedAt),
        desc(pricingVersions.updatedAt),
        desc(pricingVersions.version),
        asc(pricingVersions.createdAt),
      );
  }

  async findPublished(
    family: PricingFamily,
    scopeType: PricingScopeType,
    scopeId: string | null,
  ): Promise<PricingVersion | null> {
    const [pricingVersion] = await this.db
      .select()
      .from(pricingVersions)
      .where(
        and(
          this.byScope(family, scopeType, scopeId),
          eq(pricingVersions.status, 'PUBLISHED'),
        ),
      )
      .orderBy(desc(pricingVersions.version))
      .limit(1);

    return pricingVersion ?? null;
  }

  async updateDraft(
    id: string,
    rules: Record<string, unknown>,
    actor: string,
  ): Promise<PricingVersion> {
    const [pricingVersion] = await this.db
      .update(pricingVersions)
      .set({
        rules,
        updatedAt: new Date(),
        updatedBy: actor,
      })
      .where(eq(pricingVersions.id, id))
      .returning();

    return pricingVersion;
  }

  async publish(id: string, actor: string): Promise<PricingVersion> {
    return this.db.transaction(async (tx) => {
      const [targetVersion] = await tx
        .select()
        .from(pricingVersions)
        .where(eq(pricingVersions.id, id))
        .limit(1);

      if (!targetVersion) {
        throw new Error(`Pricing revision not found: ${id}`);
      }

      await tx
        .update(pricingVersions)
        .set({
          status: 'ARCHIVED',
          updatedAt: new Date(),
          updatedBy: actor,
        })
        .where(
          and(
            this.byScope(targetVersion.family, targetVersion.scopeType, targetVersion.scopeId),
            eq(pricingVersions.status, 'PUBLISHED'),
          ),
        );

      const [publishedVersion] = await tx
        .update(pricingVersions)
        .set({
          status: 'PUBLISHED',
          updatedAt: new Date(),
          updatedBy: actor,
          publishedAt: new Date(),
          publishedBy: actor,
        })
        .where(eq(pricingVersions.id, id))
        .returning();

      this.logger.info('Pricing revision published', {
        pricingVersionId: publishedVersion.id,
        family: publishedVersion.family,
        scopeType: publishedVersion.scopeType,
        scopeId: publishedVersion.scopeId,
        version: publishedVersion.version,
      });

      return publishedVersion;
    });
  }

  async archive(id: string, actor: string): Promise<PricingVersion> {
    const [pricingVersion] = await this.db
      .update(pricingVersions)
      .set({
        status: 'ARCHIVED',
        updatedAt: new Date(),
        updatedBy: actor,
      })
      .where(eq(pricingVersions.id, id))
      .returning();

    return pricingVersion;
  }

  async countAll(): Promise<number> {
    const revisions = await this.db.select({ id: pricingVersions.id }).from(pricingVersions);
    return revisions.length;
  }

  async deleteAll(): Promise<number> {
    const existing = await this.countAll();
    await this.db.delete(pricingVersions);
    return existing;
  }

  private byScope(
    family: PricingFamily,
    scopeType: PricingScopeType,
    scopeId: string | null,
  ) {
    return scopeId
      ? and(
          eq(pricingVersions.family, family),
          eq(pricingVersions.scopeType, scopeType),
          eq(pricingVersions.scopeId, scopeId),
        )
      : and(
          eq(pricingVersions.family, family),
          eq(pricingVersions.scopeType, scopeType),
          isNull(pricingVersions.scopeId),
        );
  }
}
