import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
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

@Injectable()
export class PricingVersionService {
  constructor(
    private readonly pricingVersionRepository: PricingVersionRepository,
    private readonly pricingRulesValidator: PricingRulesValidatorService,
    private readonly pricingDefaultsService: PricingDefaultsService,
  ) {}

  async getPublished(input: PricingScopeQueryDto, canManageGlobal: boolean): Promise<PricingRevisionDetailDto> {
    const normalizedScopeId = this.normalizeScope(input.scopeType, input.scopeId);
    this.assertScopeAccess(input.scopeType, canManageGlobal);

    const pricingVersion = await this.pricingVersionRepository.findPublished(
      input.family,
      input.scopeType,
      normalizedScopeId,
    );

    if (!pricingVersion) {
      throw new NotFoundException(
        `No published pricing revision found for ${input.family}/${input.scopeType}`,
      );
    }

    return this.toDetail(pricingVersion);
  }

  async getRevisionPicker(
    input: PricingScopeQueryDto,
    canManageGlobal: boolean,
  ): Promise<PricingRevisionPickerDto> {
    const normalizedScopeId = this.normalizeScope(input.scopeType, input.scopeId);
    this.assertScopeAccess(input.scopeType, canManageGlobal);

    const revisions = await this.pricingVersionRepository.findByScope(
      input.family,
      input.scopeType,
      normalizedScopeId,
    );

    const publishedRevision = revisions.find((revision) => revision.status === 'PUBLISHED') ?? null;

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
    this.assertScopeAccess(pricingVersion.scopeType, canManageGlobal);
    return this.toDetail(pricingVersion);
  }

  /**
   * The pricing service resolves exactly what the caller requested.
   * It never performs a hidden fallback to the active revision.
   * Consumers must request both their preferred revision and the active one,
   * then consciously choose the fallback they want to keep.
   */
  async resolveMany(
    input: PricingResolveManyDto,
    canManageGlobal: boolean,
  ): Promise<PricingResolveManyResponseDto> {
    const results = await Promise.all(
      input.queries.map((query) => this.resolveQuery(query, canManageGlobal)),
    );

    return {
      results: Object.fromEntries(results.map((result) => [result.key, result])),
    };
  }

  async createDraft(
    input: CreatePricingRevisionDto,
    actor: string,
    canManageGlobal: boolean,
  ): Promise<PricingRevisionDetailDto> {
    const normalizedScopeId = this.normalizeScope(input.scopeType, input.scopeId);
    this.assertScopeAccess(input.scopeType, canManageGlobal);

    const validatedRules = this.pricingRulesValidator.validate(input.family, input.rules);
    const latestVersion = await this.pricingVersionRepository.findLatestVersion(
      input.family,
      input.scopeType,
      normalizedScopeId,
    );

    const createdVersion = await this.pricingVersionRepository.create({
      family: input.family,
      scopeType: input.scopeType,
      scopeId: normalizedScopeId,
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
    this.assertScopeAccess(existingRevision.scopeType, canManageGlobal);

    if (existingRevision.status !== 'DRAFT') {
      throw new BadRequestException('Only draft revisions can be edited');
    }

    const validatedRules = this.pricingRulesValidator.validate(existingRevision.family, input.rules);

    const updatedRevision = await this.pricingVersionRepository.updateDraft(
      id,
      validatedRules as Record<string, unknown>,
      actor,
    );

    return this.toDetail(updatedRevision);
  }

  async publish(id: string, actor: string, canManageGlobal: boolean): Promise<PricingRevisionDetailDto> {
    const targetVersion = await this.mustFindRevision(id);
    this.assertScopeAccess(targetVersion.scopeType, canManageGlobal);

    if (targetVersion.status === 'PUBLISHED') {
      return this.toDetail(targetVersion);
    }

    const publishedVersion = await this.pricingVersionRepository.publish(id, actor);
    return this.toDetail(publishedVersion);
  }

  async archive(id: string, actor: string, canManageGlobal: boolean): Promise<PricingRevisionDetailDto> {
    const targetVersion = await this.mustFindRevision(id);
    this.assertScopeAccess(targetVersion.scopeType, canManageGlobal);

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
      const validatedRules = this.pricingRulesValidator.validate(
        defaultRevision.family,
        defaultRevision.rules,
      );

      const createdDraft = await this.pricingVersionRepository.create({
        family: defaultRevision.family,
        scopeType: 'GLOBAL',
        scopeId: null,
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

      const normalizedScopeId = this.normalizeScope(query.scopeType, query.scopeId);
      this.assertScopeAccess(query.scopeType, canManageGlobal);

      const pricingVersion = await this.pricingVersionRepository.findPublished(
        query.family,
        query.scopeType,
        normalizedScopeId,
      );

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
      throw new BadRequestException(
        `Pricing revision ${query.revisionId} does not belong to ${query.family}`,
      );
    }

    this.assertScopeAccess(pricingVersion.scopeType, canManageGlobal);

    return {
      key: query.key,
      family: query.family,
      mode: query.mode,
      found: true,
      revision: this.toDetail(pricingVersion),
    };
  }

  private assertScopeAccess(scopeType: string, canManageGlobal: boolean): void {
    if (!canManageGlobal && scopeType !== 'AGENCY') {
      throw new ForbiddenException('Only platform admins can manage GLOBAL pricing revisions');
    }
  }

  private normalizeScope(scopeType: string, scopeId?: string): string | null {
    if (scopeType === 'GLOBAL') {
      if (scopeId) {
        throw new BadRequestException('scopeId must be omitted for GLOBAL scope');
      }

      return null;
    }

    if (!scopeId) {
      throw new BadRequestException('scopeId is required for AGENCY scope');
    }

    return scopeId;
  }

  private toSummary(pricingVersion: PricingVersion): PricingRevisionSummaryDto {
    return {
      id: pricingVersion.id,
      family: pricingVersion.family,
      scopeType: pricingVersion.scopeType,
      scopeId: pricingVersion.scopeId,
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
