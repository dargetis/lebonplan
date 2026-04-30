import { BadRequestException } from '@nestjs/common';
import { PricingRulesValidatorService } from './pricing-rules-validator.service';

describe('PricingRulesValidatorService', () => {
  let service: PricingRulesValidatorService;

  beforeEach(() => {
    service = new PricingRulesValidatorService();
  });

  it('validates announcement pricing rules', () => {
    const rules = service.validate('ANNOUNCEMENT_PRICING', {
      currency: 'XAF',
      tiers: [
        {
          default: {
            id: 'tier-1',
            minValueFcfa: 0,
            maxValueFcfa: null,
            platformPercent: 5,
          },
          byCategory: [],
        },
      ],
    });

    expect(rules.currency).toBe('XAF');
    expect(rules.tiers).toHaveLength(1);
  });

  it('rejects tier gaps', () => {
    expect(() =>
      service.validate('TRANSPORTER_PRICING', {
        currency: 'XAF',
        distanceUnit: 'KM',
        tiers: [
          {
            default: {
              id: 'tier-1',
              minValueFcfa: 0,
              maxValueFcfa: 100000,
              pricePerKmFcfa: 35,
            },
            byCategory: [],
          },
          {
            default: {
              id: 'tier-2',
              minValueFcfa: 100005,
              maxValueFcfa: null,
              pricePerKmFcfa: 45,
            },
            byCategory: [],
          },
        ],
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects invalid provider pricing rules', () => {
    expect(() =>
      service.validate('PAYMENT_PROVIDER_PRICING', {
        currency: 'EUR',
        providers: [],
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects duplicated payment providers', () => {
    expect(() =>
      service.validate('PAYMENT_PROVIDER_PRICING', {
        currency: 'XAF',
        providers: [
          { provider: 'MOMO', paymentPercent: 2 },
          { provider: 'MOMO', paymentPercent: 3 },
        ],
      }),
    ).toThrow(BadRequestException);
  });
});
