import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PricingVersionService } from './pricing-version.service';
import { PricingVersionRepository } from '../../repositories/pricing-version.repository';
import { PricingRulesValidatorService } from './pricing-rules-validator.service';
import { PricingDefaultsService } from './pricing-defaults.service';

describe('PricingVersionService', () => {
  let service: PricingVersionService;
  let repository: jest.Mocked<PricingVersionRepository>;
  let validator: jest.Mocked<PricingRulesValidatorService>;
  let defaultsService: jest.Mocked<PricingDefaultsService>;

  beforeEach(() => {
    repository = {
      archive: jest.fn(),
      countAll: jest.fn(),
      create: jest.fn(),
      deleteAll: jest.fn(),
      findById: jest.fn(),
      findByScope: jest.fn(),
      findLatestVersion: jest.fn(),
      findPublished: jest.fn(),
      publish: jest.fn(),
      updateDraft: jest.fn(),
    } as unknown as jest.Mocked<PricingVersionRepository>;

    validator = {
      validate: jest.fn(),
    } as unknown as jest.Mocked<PricingRulesValidatorService>;

    defaultsService = {
      getGlobalDefaults: jest.fn(),
    } as unknown as jest.Mocked<PricingDefaultsService>;

    service = new PricingVersionService(repository, validator, defaultsService);
  });

  it('creates a draft with incremented revision number', async () => {
    validator.validate.mockReturnValue({
      currency: 'XAF',
      tiers: [],
    });
    repository.findLatestVersion.mockResolvedValue(2);
    repository.create.mockResolvedValue({
      id: 'pricing-version-id',
      family: 'ANNOUNCEMENT_PRICING',
      scopeType: 'GLOBAL',
      scopeId: null,
      version: 3,
      status: 'DRAFT',
      rules: {
        currency: 'XAF',
        tiers: [],
      },
      createdBy: 'admin@lebonplan.cm',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
      updatedBy: 'admin@lebonplan.cm',
      updatedAt: new Date('2026-03-01T00:00:00.000Z'),
      publishedAt: null,
      publishedBy: null,
    });

    const result = await service.createDraft(
      {
        family: 'ANNOUNCEMENT_PRICING',
        scopeType: 'GLOBAL',
        rules: {
          currency: 'XAF',
          tiers: [],
        },
      },
      'admin@lebonplan.cm',
      true,
    );

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        version: 3,
        scopeId: null,
        status: 'DRAFT',
        createdBy: 'admin@lebonplan.cm',
        updatedBy: 'admin@lebonplan.cm',
      }),
    );
    expect(result.revision).toBe(3);
  });

  it('rejects global scope creation for non admin actors', async () => {
    await expect(
      service.createDraft(
        {
          family: 'ANNOUNCEMENT_PRICING',
          scopeType: 'GLOBAL',
          rules: {},
        },
        'agency@lebonplan.cm',
        false,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('fails when publishing a missing revision', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.publish('missing-id', 'admin@lebonplan.cm', true)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('prevents direct archive of a published revision', async () => {
    repository.findById.mockResolvedValue({
      id: 'published-id',
      family: 'ANNOUNCEMENT_PRICING',
      scopeType: 'GLOBAL',
      scopeId: null,
      version: 1,
      status: 'PUBLISHED',
      rules: {},
      createdBy: 'admin@lebonplan.cm',
      createdAt: new Date(),
      updatedBy: 'admin@lebonplan.cm',
      updatedAt: new Date(),
      publishedAt: new Date(),
      publishedBy: 'admin@lebonplan.cm',
    });

    await expect(service.archive('published-id', 'admin@lebonplan.cm', true)).rejects.toThrow(
      BadRequestException,
    );
  });
});
