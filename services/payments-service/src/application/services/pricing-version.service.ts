import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  normalizeSymmetricRouteKey,
  parsePricingScope,
  serializePricingScope,
} from '@lebonplan/shared-pricing';
import {
  CreatePricingRevisionDto,
  InitializeDefaultPricingResponseDto,
  PricingResolveManyDto,
  PricingResolveManyResponseDto,
  PricingResolveQueryDto,
  PricingResolveResultDto,
  PricingRevisionDetailDto,
  PricingRevisionPickerDto,
  PricingRevisionSummaryDto,
  PricingScopeQueryDto,
  UpdatePricingRevisionDto,
} from '../dto/pricing-version.dto';
import { PricingVersionRepository } from '../../repositories/pricing-version.repository';
import { PricingDefaultsService } from './pricing-defaults.service';
import { PricingRulesValidatorService } from './pricing-rules-validator.service';
import { PricingVersion } from '../../database/schema/pricing-versions.schema';
import { PricingFamily, PricingScopeType } from '../../domain/pricing/pricing.types';

@Injectable()
export class PricingVersionService {
  constructor(
    private readonly pricingVersionRepository: PricingVersionRepository,
    private readonly pricingRulesValidator: PricingRulesValidatorService,
    private readonly pricingDefaultsService: PricingDefaultsService,
  ) {}

  async getPublished(input: PricingScopeQueryDto, canManageGlobal: boolean): Promise<PricingRevisionDetailDto> {
    const scope = this.buildScopeForLookup(input.family, input.scopeType, input.scopeId, input.scopeDetail);
    this.assertScopeReadAccess(input.scopeType, canManageGlobal);

    const pricingVersion = await this.pricingVersionRepository.findPublished(input.family, scope);

    if (!pricingVersion) {
      throw new NotFoundException(`No published pricing revision found for ${input.family}/${scope}`);
    }

    return this.toDetail(pricingVersion);
  }

  async getRevisionPicker(
    input: PricingScopeQueryDto,
    canManageGlobal: boolean,
  ): Promise<PricingRevisionPickerDto> {
    this.assertScopeManageAccess(input.scopeType, canManageGlobal);

    const useScopedPrefixListing =
      input.family === 'AGENCY_ROUTE_PRICING' &&
      input.scopeType === 'AGENCY' &&
      Boolean(input.scopeId) &&
      !input.scopeDetail;

    const scope = useScopedPrefixListing
      ? this.buildScopeForAgencyBase(input.scopeId!)
      : this.buildScopeForLookup(input.family, input.scopeType, input.scopeId, input.scopeDetail);

    const revisions = await this.pricingVersionRepository.findByScope(input.family, scope, {
      prefix: useScopedPrefixListing,
    });

    const publishedRevision = useScopedPrefixListing
      ? null
      : revisions.find((revision) => revision.status === 'PUBLISHED') ?? null;

    return {
      publishedRevisionId: publishedRevision?.id ?? null,
      revisions: revisions
        .sort(
          (left, right) =>
            this.statusOrder(left.status) - this.statusOrder(right.status) || right.version - left.version,
        )
        .map((revision) => this.toSummary(revision)),
    };
  }

  async getRevisionById(id: string, canManageGlobal: boolean): Promise<PricingRevisionDetailDto> {
    const pricingVersion = await this.mustFindRevision(id);
    this.assertScopeReadAccess(parsePricingScope(pricingVersion.scope).scopeType, canManageGlobal);
    return this.toDetail(pricingVersion);
  }

  async resolveMany(
    input: PricingResolveManyDto,
    canManageGlobal: boolean,
  ): Promise<PricingResolveManyResponseDto> {
    const results = await Promise.all(input.queries.map((query) => this.resolveQuery(query, canManageGlobal)));

    return {
      results: Object.fromEntries(results.map((result) => [result.key, result])),
    };
  }

  async createDraft(
    input: CreatePricingRevisionDto,
    actor: string,
    canManageGlobal: boolean,
  ): Promise<PricingRevisionDetailDto> {
    this.assertScopeManageAccess(input.scopeType, canManageGlobal);

    const validatedRules = this.pricingRulesValidator.validate(input.family, input.rules);
    const scope = this.buildScopeForCreate(
      input.family,
      input.scopeType,
      input.scopeId,
      input.scopeDetail,
      validatedRules as Record<string, unknown>,
    );

    const latestVersion = await this.pricingVersionRepository.findLatestVersion(input.family, scope);

    const createdVersion = await this.pricingVersionRepository.create({
      family: input.family,
      scope,
      version: latestVersion + 1,
      status: 'DRAFT',
      rules: validatedRules,
      createdBy: actor,
      updatedBy: actor,
    });

    return this.toDetail(createdVersion);
  }

  async updateDraft(
    id: string,
    input: UpdatePricingRevisionDto,
    actor: string,
    canManageGlobal: boolean,
  ): Promise<PricingRevisionDetailDto> {
    const existingRevision = await this.mustFindRevision(id);
    const existingScope = parsePricingScope(existingRevision.scope);
    this.assertScopeManageAccess(existingScope.scopeType, canManageGlobal);

    if (existingRevision.status !== 'DRAFT') {
      throw new BadRequestException('Only draft revisions can be edited');
    }

    const validatedRules = this.pricingRulesValidator.validate(existingRevision.family, input.rules);
    const computedScope = this.buildScopeForCreate(
      existingRevision.family,
      existingScope.scopeType,
      existingScope.scopeId ?? undefined,
      existingScope.scopeDetail ?? undefined,
      validatedRules as Record<string, unknown>,
    );

    if (computedScope !== existingRevision.scope) {
      throw new BadRequestException('Draft scope cannot change after creation');
    }

    const updatedRevision = await this.pricingVersionRepository.updateDraft(
      id,
      validatedRules as Record<string, unknown>,
      actor,
    );

    return this.toDetail(updatedRevision);
  }

  async publish(id: string, actor: string, canManageGlobal: boolean): Promise<PricingRevisionDetailDto> {
    const targetVersion = await this.mustFindRevision(id);
    this.assertScopeManageAccess(parsePricingScope(targetVersion.scope).scopeType, canManageGlobal);

    if (targetVersion.status === 'PUBLISHED') {
      return this.toDetail(targetVersion);
    }

    const publishedVersion = await this.pricingVersionRepository.publish(id, actor);
    return this.toDetail(publishedVersion);
  }

  async archive(id: string, actor: string, canManageGlobal: boolean): Promise<PricingRevisionDetailDto> {
    const targetVersion = await this.mustFindRevision(id);
    this.assertScopeManageAccess(parsePricingScope(targetVersion.scope).scopeType, canManageGlobal);

    if (targetVersion.status === 'PUBLISHED') {
      throw new BadRequestException(
        'A published revision cannot be archived directly. Publish another revision first.',
      );
    }

    if (targetVersion.status === 'ARCHIVED') {
      return this.toDetail(targetVersion);
    }

    const archivedVersion = await this.pricingVersionRepository.archive(id, actor);
    return this.toDetail(archivedVersion);
  }

  async initializeDefaults(
    erase: boolean,
    actor: string,
  ): Promise<InitializeDefaultPricingResponseDto> {
    const existingCount = await this.pricingVersionRepository.countAll();

    if (!erase && existingCount > 0) {
      throw new BadRequestException(
        'Pricing revisions already exist. Use erase=true to reset all pricing revisions.',
      );
    }

    let deletedVersionsCount = 0;
    if (erase) {
      deletedVersionsCount = await this.pricingVersionRepository.deleteAll();
    }

    const createdVersions: PricingRevisionSummaryDto[] = [];
    const defaults = this.pricingDefaultsService.getGlobalDefaults();

    for (const defaultRevision of defaults) {
      const validatedRules = this.pricingRulesValidator.validate(defaultRevision.family, defaultRevision.rules);

      const createdDraft = await this.pricingVersionRepository.create({
        family: defaultRevision.family,
        scope: serializePricingScope({ scopeType: 'GLOBAL' }),
        version: 1,
        status: 'DRAFT',
        rules: validatedRules,
        createdBy: actor,
        updatedBy: actor,
      });

      const published = await this.pricingVersionRepository.publish(createdDraft.id, actor);
      createdVersions.push(this.toSummary(published));
    }

    return {
      mode: erase ? 'RESET' : 'INITIALIZE',
      deletedVersionsCount,
      createdVersions,
      warning: erase
        ? 'All previous pricing revisions were deleted and replaced with freshly published defaults.'
        : undefined,
    };
  }

  private async mustFindRevision(id: string): Promise<PricingVersion> {
    const pricingVersion = await this.pricingVersionRepository.findById(id);

    if (!pricingVersion) {
      throw new NotFoundException(`Pricing revision not found: ${id}`);
    }

    return pricingVersion;
  }

  private async resolveQuery(
    query: PricingResolveQueryDto,
    canManageGlobal: boolean,
  ): Promise<PricingResolveResultDto> {
    if (query.mode === 'ACTIVE') {
      if (!query.scopeType) {
        throw new BadRequestException(`scopeType is required for ACTIVE query ${query.key}`);
      }

      const scope = this.buildScopeForLookup(query.family, query.scopeType, query.scopeId, query.scopeDetail);
      this.assertScopeReadAccess(query.scopeType, canManageGlobal);

      const pricingVersion = await this.pricingVersionRepository.findPublished(query.family, scope);

      if (!pricingVersion) {
        return {
          key: query.key,
          family: query.family,
          mode: query.mode,
          found: false,
        };
      }

      return {
        key: query.key,
        family: query.family,
        mode: query.mode,
        found: true,
        revision: this.toDetail(pricingVersion),
      };
    }

    if (!query.revisionId) {
      throw new BadRequestException(`revisionId is required for REVISION query ${query.key}`);
    }

    const pricingVersion = await this.pricingVersionRepository.findById(query.revisionId);

    if (!pricingVersion) {
      return {
        key: query.key,
        family: query.family,
        mode: query.mode,
        found: false,
      };
    }

    if (pricingVersion.family !== query.family) {
      throw new BadRequestException(`Pricing revision ${query.revisionId} does not belong to ${query.family}`);
    }

    this.assertScopeReadAccess(parsePricingScope(pricingVersion.scope).scopeType, canManageGlobal);

    return {
      key: query.key,
      family: query.family,
      mode: query.mode,
      found: true,
      revision: this.toDetail(pricingVersion),
    };
  }

  private assertScopeManageAccess(scopeType: PricingScopeType, canManageGlobal: boolean): void {
    if (!canManageGlobal && scopeType !== 'AGENCY') {
      throw new ForbiddenException('Only platform admins can manage GLOBAL pricing revisions');
    }
  }

  private assertScopeReadAccess(scopeType: PricingScopeType, canManageGlobal: boolean): void {
    if (scopeType === 'GLOBAL') {
      return;
    }

    this.assertScopeManageAccess(scopeType, canManageGlobal);
  }

  private buildScopeForLookup(
    family: PricingFamily,
    scopeType: PricingScopeType,
    scopeId?: string,
    scopeDetail?: string,
  ): string {
    if (family === 'AGENCY_ROUTE_PRICING') {
      const agencyScopeId = this.requireAgencyScopeId(scopeType, scopeId);
      if (!scopeDetail) {
        throw new BadRequestException('scopeDetail is required for AGENCY_ROUTE_PRICING lookup');
      }

      return serializePricingScope({
        scopeType,
        scopeId: agencyScopeId,
        scopeDetail: normalizeSymmetricRouteKey(scopeDetail),
      });
    }

    if (scopeType === 'GLOBAL') {
      if (scopeId || scopeDetail) {
        throw new BadRequestException('GLOBAL scope cannot contain scopeId or scopeDetail');
      }
      return serializePricingScope({ scopeType: 'GLOBAL' });
    }

    const agencyScopeId = this.requireAgencyScopeId(scopeType, scopeId);
    if (scopeDetail) {
      throw new BadRequestException('scopeDetail is not supported for this pricing family');
    }

    return serializePricingScope({ scopeType, scopeId: agencyScopeId });
  }

  private buildScopeForCreate(
    family: PricingFamily,
    scopeType: PricingScopeType,
    scopeId: string | undefined,
    scopeDetail: string | undefined,
    rules: Record<string, unknown>,
  ): string {
    if (family === 'AGENCY_ROUTE_PRICING') {
      const agencyScopeId = this.requireAgencyScopeId(scopeType, scopeId);
      const routeKey = this.extractRouteKeyFromRules(rules);
      const normalizedRouteKey = normalizeSymmetricRouteKey(routeKey);

      if (scopeDetail && normalizeSymmetricRouteKey(scopeDetail) !== normalizedRouteKey) {
        throw new BadRequestException('scopeDetail must match rules.routeKey for AGENCY_ROUTE_PRICING');
      }

      return serializePricingScope({
        scopeType,
        scopeId: agencyScopeId,
        scopeDetail: normalizedRouteKey,
      });
    }

    return this.buildScopeForLookup(family, scopeType, scopeId, scopeDetail);
  }

  private buildScopeForAgencyBase(scopeId: string): string {
    return serializePricingScope({ scopeType: 'AGENCY', scopeId });
  }

  private requireAgencyScopeId(scopeType: PricingScopeType, scopeId?: string): string {
    if (scopeType === 'GLOBAL') {
      throw new BadRequestException('GLOBAL scope cannot be used here');
    }

    if (!scopeId) {
      throw new BadRequestException('scopeId is required for AGENCY scope');
    }

    return scopeId;
  }

  private extractRouteKeyFromRules(rules: Record<string, unknown>): string {
    const routeKey = rules.routeKey;
    if (typeof routeKey !== 'string' || !routeKey.trim()) {
      throw new BadRequestException('rules.routeKey is required for AGENCY_ROUTE_PRICING');
    }

    return routeKey;
  }

  private toSummary(pricingVersion: PricingVersion): PricingRevisionSummaryDto {
    const parsedScope = parsePricingScope(pricingVersion.scope);

    return {
      id: pricingVersion.id,
      family: pricingVersion.family,
      scopeType: parsedScope.scopeType,
      scopeId: parsedScope.scopeId ?? null,
      scopeDetail: parsedScope.scopeDetail ?? null,
      revision: pricingVersion.version,
      status: pricingVersion.status,
      createdAt: pricingVersion.createdAt,
      createdBy: pricingVersion.createdBy,
      updatedAt: pricingVersion.updatedAt,
      updatedBy: pricingVersion.updatedBy,
      publishedAt: pricingVersion.publishedAt,
      publishedBy: pricingVersion.publishedBy,
    };
  }

  private toDetail(pricingVersion: PricingVersion): PricingRevisionDetailDto {
    return {
      ...this.toSummary(pricingVersion),
      rules: pricingVersion.rules as Record<string, unknown>,
    };
  }

  private statusOrder(status: string): number {
    switch (status) {
      case 'PUBLISHED':
        return 0;
      case 'DRAFT':
        return 1;
      case 'ARCHIVED':
      default:
        return 2;
    }
  }
}
