import type {
  AnnouncementPricingRules,
  PaymentProviderPricingRules,
  PricingResolveManyResponse,
} from '@lebonplan/shared-pricing';
import { PriceDisplayService } from '../price-display.service';
import { PricingHttpService } from '../pricing.http.service';

const announcementRules: AnnouncementPricingRules = {
  currency: 'XAF',
  tiers: [
    {
      default: {
        id: 'tier-1',
        minValueFcfa: 0,
        maxValueFcfa: null,
        platformPercent: 15,
      },
      byCategory: [],
    },
  ],
};

const paymentProviderRules: PaymentProviderPricingRules = {
  currency: 'XAF',
  providers: [{ provider: 'MOMO', paymentPercent: 0 }],
};

function buildResolveManyResponse(): PricingResolveManyResponse {
  return {
    results: {
      announcement_active: {
        key: 'announcement_active',
        family: 'ANNOUNCEMENT_PRICING',
        mode: 'ACTIVE',
        found: true,
        revision: {
          id: 'ann-rev-1',
          family: 'ANNOUNCEMENT_PRICING',
          scopeType: 'GLOBAL',
          scopeId: null,
          revision: 1,
          status: 'PUBLISHED',
          createdAt: '2026-01-01T00:00:00.000Z',
          createdBy: 'test',
          updatedAt: '2026-01-01T00:00:00.000Z',
          updatedBy: 'test',
          publishedAt: '2026-01-01T00:00:00.000Z',
          publishedBy: 'test',
          rules: announcementRules,
        },
      },
      payment_provider_active: {
        key: 'payment_provider_active',
        family: 'PAYMENT_PROVIDER_PRICING',
        mode: 'ACTIVE',
        found: true,
        revision: {
          id: 'pay-rev-1',
          family: 'PAYMENT_PROVIDER_PRICING',
          scopeType: 'GLOBAL',
          scopeId: null,
          revision: 1,
          status: 'PUBLISHED',
          createdAt: '2026-01-01T00:00:00.000Z',
          createdBy: 'test',
          updatedAt: '2026-01-01T00:00:00.000Z',
          updatedBy: 'test',
          publishedAt: '2026-01-01T00:00:00.000Z',
          publishedBy: 'test',
          rules: paymentProviderRules,
        },
      },
    },
  };
}

describe('PriceDisplayService', () => {
  let service: PriceDisplayService;
  let pricingHttpService: jest.Mocked<PricingHttpService>;

  beforeEach(() => {
    pricingHttpService = {
      resolveMany: jest.fn().mockResolvedValue(buildResolveManyResponse()),
    } as unknown as jest.Mocked<PricingHttpService>;

    service = new PriceDisplayService(pricingHttpService);
  });

  it('rehydrates the seller-entered original price for without_commission announcements', async () => {
    const result = await service.calculateDisplayPriceForAnnouncement({
      price: 58,
      discount: 4950,
      priceDisplayMode: 'without_commission',
      categoryId: 'category-1',
      pricingRefs: [],
    });

    expect(result.priceDisplay.displayPrice).toBe(58);
    expect(result.priceDisplay.sellerReceives).toBe(50);
    expect(result.priceDisplay.inputPrice).toBe(5000);
    expect(result.priceDisplay.inputDiscountAmount).toBe(4950);
    expect(result.priceDisplay.discountedInputPrice).toBe(50);
    expect(result.priceDisplay.originalPrice).toBe(5000);
    expect(result.priceDisplay.originalDisplayPrice).toBe(5750);
    expect(result.priceDisplay.displayDiscountAmount).toBe(5692);
    expect(result.priceDisplay.discountPercentage).toBe(99);
  });

  it('uses the original input tier to compute the original displayed price', async () => {
    pricingHttpService.resolveMany.mockResolvedValue({
      results: {
        announcement_active: {
          key: 'announcement_active',
          family: 'ANNOUNCEMENT_PRICING',
          mode: 'ACTIVE',
          found: true,
          revision: {
            id: 'ann-rev-2',
            family: 'ANNOUNCEMENT_PRICING',
            scopeType: 'GLOBAL',
            scopeId: null,
            revision: 1,
            status: 'PUBLISHED',
            createdAt: '2026-01-01T00:00:00.000Z',
            createdBy: 'test',
            updatedAt: '2026-01-01T00:00:00.000Z',
            updatedBy: 'test',
            publishedAt: '2026-01-01T00:00:00.000Z',
            publishedBy: 'test',
            rules: {
              currency: 'XAF',
              tiers: [
                {
                  default: {
                    id: 'tier-small',
                    minValueFcfa: 0,
                    maxValueFcfa: 1000,
                    platformPercent: 10,
                  },
                  byCategory: [],
                },
                {
                  default: {
                    id: 'tier-large',
                    minValueFcfa: 1000,
                    maxValueFcfa: null,
                    platformPercent: 20,
                  },
                  byCategory: [],
                },
              ],
            } satisfies AnnouncementPricingRules,
          },
        },
        payment_provider_active: buildResolveManyResponse().results
          .payment_provider_active,
      },
    });

    const result = await service.calculateDisplayPrice(
      1500,
      1000,
      'without_commission',
    );

    expect(result.displayPrice).toBe(550);
    expect(result.originalDisplayPrice).toBe(1800);
    expect(result.displayDiscountAmount).toBe(1250);
    expect(result.discountPercentage).toBe(69);
  });
});
