import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, max, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { LoggerService } from '@lebonplan/shared-logging';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import {
  NewPricingVersion,
  pricingVersions,
  PricingVersion,
} from '../database/schema/pricing-versions.schema';
import { PricingFamily } from '../domain/pricing/pricing.types';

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
      scope: pricingVersion.scope,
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

  async findLatestVersion(family: PricingFamily, scope: string): Promise<number> {
    const [result] = await this.db
      .select({ value: max(pricingVersions.version) })
      .from(pricingVersions)
      .where(this.byScope(family, scope));

    return result?.value ?? 0;
  }

  async findByScope(family: PricingFamily, scope: string): Promise<PricingVersion[]> {
    return this.db
      .select()
      .from(pricingVersions)
      .where(this.byScope(family, scope))
      .orderBy(
        desc(pricingVersions.status),
        desc(pricingVersions.publishedAt),
        desc(pricingVersions.updatedAt),
        desc(pricingVersions.version),
        asc(pricingVersions.createdAt),
      );
  }

  async findPublished(family: PricingFamily, scope: string): Promise<PricingVersion | null> {
    const [pricingVersion] = await this.db
      .select()
      .from(pricingVersions)
      .where(
        and(this.byScope(family, scope), eq(pricingVersions.status, 'PUBLISHED')),
      )
      .orderBy(desc(pricingVersions.version))
      .limit(1);

    return pricingVersion ?? null;
  }

  async findPublishedAgencyRoutePricings(routeKey: string, scopes: string[]): Promise<PricingVersion[]> {
    if (scopes.length === 0) {
      return [];
    }

    return this.db
      .select()
      .from(pricingVersions)
      .where(
        and(
          eq(pricingVersions.family, 'AGENCY_ROUTE_PRICING'),
          eq(pricingVersions.status, 'PUBLISHED'),
          inArray(pricingVersions.scope, scopes),
          sql<boolean>`
            exists (
              select 1
              from jsonb_array_elements(coalesce(${pricingVersions.rules} -> 'routes', '[]'::jsonb)) as route
              where route ->> 'routeKey' = ${routeKey}
            )
          `,
        ),
      )
      .orderBy(desc(pricingVersions.version));
  }

  async deleteByScope(family: PricingFamily, scope: string): Promise<number> {
    const existing = await this.db
      .select({ id: pricingVersions.id })
      .from(pricingVersions)
      .where(this.byScope(family, scope));

    if (existing.length === 0) {
      return 0;
    }

    await this.db.delete(pricingVersions).where(this.byScope(family, scope));
    return existing.length;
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
            this.byScope(targetVersion.family, targetVersion.scope),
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
        scope: publishedVersion.scope,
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

  private byScope(family: PricingFamily, scope: string) {
    return and(eq(pricingVersions.family, family), eq(pricingVersions.scope, scope));
  }
}
