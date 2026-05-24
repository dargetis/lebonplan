import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  AnnouncementPriceDisplayMode,
  AnnouncementPricingRules,
  PaymentProviderPricingRules,
  PricingResolveManyRequest,
  PricingRevisionDetail,
  PricingRevisionRef,
} from '@lebonplan/shared-pricing';
import { PricingHttpService } from './pricing.http.service';

export interface PriceDisplayResult {
  displayPrice: number;
  finalPrice: number;
  sellerReceives: number;
  commission: number;
  commissionPercentage: number;
  inputPrice: number;
  inputDiscountAmount: number;
  originalPrice: number;
  discountedInputPrice: number;
  originalDisplayPrice: number;
  displayDiscountAmount: number;
  discountPercentage: number;
  discount: number;
  priceDisplayMode: AnnouncementPriceDisplayMode;
}

export interface PriceDisplayComputation {
  priceDisplay: PriceDisplayResult;
  pricingRefs: PricingRevisionRef[];
}

type AnnouncementPricingInput = {
  price: number;
  discount?: number;
  priceDisplayMode?: AnnouncementPriceDisplayMode | string;
  categoryId?: string;
  pricingRefs?: unknown;
};

type ApplicableTier = {
  min: number;
  max: number | null;
  percentage: number;
};

@Injectable()
export class PriceDisplayService {
  constructor(private readonly pricingHttpService: PricingHttpService) {}

  async calculateDisplayPrice(
    originalPrice: number,
    discount = 0,
    priceDisplayMode: AnnouncementPriceDisplayMode = 'without_commission',
    categoryId?: string,
    pricingRefs?: unknown,
  ): Promise<PriceDisplayResult> {
    const result = await this.calculatePricingState(
      originalPrice,
      discount,
      priceDisplayMode,
      categoryId,
      pricingRefs,
    );

    return result.priceDisplay;
  }

  async calculatePricingState(
    originalPrice: number,
    discount = 0,
    priceDisplayMode: AnnouncementPriceDisplayMode = 'without_commission',
    categoryId?: string,
    pricingRefs?: unknown,
  ): Promise<PriceDisplayComputation> {
    const resolvedPricing = await this.resolvePricingRules(pricingRefs);
    const discountedInputPrice = this.toCurrency(Math.max(0, originalPrice - discount));

    const priceDisplay =
      priceDisplayMode === 'with_commission'
        ? this.buildPreviewFromPublicTarget(
            originalPrice,
            discount,
            discountedInputPrice,
            priceDisplayMode,
            resolvedPricing.announcement.rules,
            categoryId,
          )
        : this.buildPreviewFromSellerTarget(
            originalPrice,
            discount,
            discountedInputPrice,
            priceDisplayMode,
            resolvedPricing.announcement.rules,
            categoryId,
          );

    return {
      priceDisplay,
      pricingRefs: resolvedPricing.pricingRefs,
    };
  }

  async calculateDisplayPricesForAnnouncements<T extends AnnouncementPricingInput>(
    announcements: T[],
  ): Promise<(T & { priceDisplay: PriceDisplayResult })[]> {
    const calculationCache = new Map<string, Promise<PriceDisplayResult>>();

    return Promise.all(
      announcements.map(async (announcement) => {
        const cacheKey = this.getCacheKey(
          announcement.price,
          announcement.discount || 0,
          announcement.priceDisplayMode || 'without_commission',
          announcement.categoryId,
          announcement.pricingRefs,
        );

        if (!calculationCache.has(cacheKey)) {
          calculationCache.set(
            cacheKey,
            this.hydrateStoredAnnouncementDisplay(
              announcement.price,
              announcement.discount || 0,
              announcement.priceDisplayMode || 'without_commission',
              announcement.categoryId,
              announcement.pricingRefs,
            ),
          );
        }

        const priceDisplay = await calculationCache.get(cacheKey)!;

        return {
          ...announcement,
          priceDisplay,
        };
      }),
    );
  }

  async calculateDisplayPriceForAnnouncement<T extends AnnouncementPricingInput>(
    announcement: T,
  ): Promise<T & { priceDisplay: PriceDisplayResult }> {
    const priceDisplay = await this.hydrateStoredAnnouncementDisplay(
      announcement.price,
      announcement.discount || 0,
      announcement.priceDisplayMode || 'without_commission',
      announcement.categoryId,
      announcement.pricingRefs,
    );

    return {
      ...announcement,
      priceDisplay,
    };
  }

  private async hydrateStoredAnnouncementDisplay(
    finalPrice: number,
    discount: number,
    priceDisplayMode: AnnouncementPriceDisplayMode | string,
    categoryId?: string,
    pricingRefs?: unknown,
  ): Promise<PriceDisplayResult> {
    const resolvedPricing = await this.resolvePricingRules(pricingRefs);
    const normalizedFinalPrice = this.toCurrency(Math.max(0, finalPrice));

    return this.buildDisplayFromStoredFinalPrice(
      normalizedFinalPrice,
      discount,
      priceDisplayMode,
      resolvedPricing.announcement.rules,
      categoryId,
    );
  }

  private buildDisplayFromStoredFinalPrice(
    finalPrice: number,
    discount: number,
    priceDisplayMode: AnnouncementPriceDisplayMode | string,
    rules: AnnouncementPricingRules,
    categoryId?: string,
  ): PriceDisplayResult {
    const normalizedMode = this.normalizePriceDisplayMode(priceDisplayMode);
    const tier = this.resolveTierFromPublicPrice(rules, finalPrice, categoryId);
    const sellerReceives = this.toCurrency(finalPrice / (1 + tier.percentage / 100));
    const commission = this.toCurrency(finalPrice - sellerReceives);

    if (normalizedMode === 'with_commission') {
      // finalPrice = prix public après réduction (ce que paie l'acheteur)
      // inputPrice/originalPrice = prix public avant réduction.
      const inputPrice = this.toCurrency(finalPrice + discount);
      return this.buildPriceDisplayResult({
        displayPrice: finalPrice,
        finalPrice,
        sellerReceives,
        commission,
        commissionPercentage: tier.percentage,
        inputPrice,
        discountedInputPrice: finalPrice,
        inputDiscountAmount: discount,
        originalDisplayPrice: inputPrice,
        priceDisplayMode: normalizedMode,
      });
    } else {
      // without_commission : finalPrice = net vendeur * (1 + rate)
      // sellerReceives = net vendeur après réduction.
      // inputPrice/originalPrice = montant saisi par le vendeur avant remise.
      const discountedInputPrice = sellerReceives;
      const inputPrice = this.toCurrency(sellerReceives + discount);
      const originalTier = this.resolveTierByBaseAmount(
        rules,
        inputPrice,
        categoryId,
      );
      const originalDisplayPrice = this.toCurrency(
        inputPrice * (1 + originalTier.percentage / 100),
      );
      return this.buildPriceDisplayResult({
        displayPrice: finalPrice,
        finalPrice,
        sellerReceives,
        commission,
        commissionPercentage: tier.percentage,
        inputPrice,
        discountedInputPrice,
        inputDiscountAmount: discount,
        originalDisplayPrice,
        priceDisplayMode: normalizedMode,
      });
    }
  }

  private buildPreviewFromSellerTarget(
    originalPrice: number,
    discount: number,
    discountedInputPrice: number,
    priceDisplayMode: AnnouncementPriceDisplayMode,
    rules: AnnouncementPricingRules,
    categoryId?: string,
  ): PriceDisplayResult {
    const tier = this.resolveTierByBaseAmount(rules, discountedInputPrice, categoryId);
    const originalTier = this.resolveTierByBaseAmount(
      rules,
      originalPrice,
      categoryId,
    );
    const commission = this.toCurrency(discountedInputPrice * (tier.percentage / 100));
    const finalPrice = this.toCurrency(discountedInputPrice + commission);
    const originalDisplayPrice = this.toCurrency(
      originalPrice * (1 + originalTier.percentage / 100),
    );

    return this.buildPriceDisplayResult({
      displayPrice: finalPrice,
      finalPrice,
      sellerReceives: discountedInputPrice,
      commission,
      commissionPercentage: tier.percentage,
      inputPrice: originalPrice,
      discountedInputPrice,
      inputDiscountAmount: discount,
      originalDisplayPrice,
      priceDisplayMode,
    });
  }

  private buildPreviewFromPublicTarget(
    originalPrice: number,
    discount: number,
    discountedInputPrice: number,
    priceDisplayMode: AnnouncementPriceDisplayMode,
    rules: AnnouncementPricingRules,
    categoryId?: string,
  ): PriceDisplayResult {
    const tier = this.resolveTierFromPublicPrice(rules, discountedInputPrice, categoryId);
    const sellerReceives = this.toCurrency(discountedInputPrice / (1 + tier.percentage / 100));
    const commission = this.toCurrency(discountedInputPrice - sellerReceives);
    return this.buildPriceDisplayResult({
      displayPrice: discountedInputPrice,
      finalPrice: discountedInputPrice,
      sellerReceives,
      commission,
      commissionPercentage: tier.percentage,
      inputPrice: originalPrice,
      discountedInputPrice,
      inputDiscountAmount: discount,
      originalDisplayPrice: originalPrice,
      priceDisplayMode,
    });
  }

  private buildPriceDisplayResult(params: {
    displayPrice: number;
    finalPrice: number;
    sellerReceives: number;
    commission: number;
    commissionPercentage: number;
    inputPrice: number;
    discountedInputPrice: number;
    inputDiscountAmount: number;
    originalDisplayPrice: number;
    priceDisplayMode: AnnouncementPriceDisplayMode;
  }): PriceDisplayResult {
    const displayDiscountAmount = this.toCurrency(
      Math.max(0, params.originalDisplayPrice - params.displayPrice),
    );
    const discountPercentage =
      params.originalDisplayPrice > 0 && displayDiscountAmount > 0
        ? Math.round(
            (displayDiscountAmount * 100) / params.originalDisplayPrice,
          )
        : 0;

    return {
      displayPrice: params.displayPrice,
      finalPrice: params.finalPrice,
      sellerReceives: params.sellerReceives,
      commission: params.commission,
      commissionPercentage: params.commissionPercentage,
      inputPrice: params.inputPrice,
      inputDiscountAmount: params.inputDiscountAmount,
      originalPrice: params.inputPrice,
      discountedInputPrice: params.discountedInputPrice,
      originalDisplayPrice: params.originalDisplayPrice,
      displayDiscountAmount,
      discountPercentage,
      discount: params.inputDiscountAmount,
      priceDisplayMode: params.priceDisplayMode,
    };
  }

  private async resolvePricingRules(pricingRefs?: unknown): Promise<{
    announcement: { ref: PricingRevisionRef; rules: AnnouncementPricingRules };
    paymentProvider: { ref: PricingRevisionRef; rules: PaymentProviderPricingRules };
    pricingRefs: PricingRevisionRef[];
  }> {
    const preferredAnnouncementRef = this.findPricingRef(pricingRefs, 'ANNOUNCEMENT_PRICING');
    const preferredPaymentProviderRef = this.findPricingRef(pricingRefs, 'PAYMENT_PROVIDER_PRICING');

    const request: PricingResolveManyRequest = {
      queries: [
        ...(preferredAnnouncementRef
          ? [
              {
                key: 'announcement_preferred',
                family: 'ANNOUNCEMENT_PRICING',
                mode: 'REVISION',
                revisionId: preferredAnnouncementRef.revisionId,
              } as const,
            ]
          : []),
        {
          key: 'announcement_active',
          family: 'ANNOUNCEMENT_PRICING',
          mode: 'ACTIVE',
          scopeType: 'GLOBAL',
          scopeId: null,
        },
        ...(preferredPaymentProviderRef
          ? [
              {
                key: 'payment_provider_preferred',
                family: 'PAYMENT_PROVIDER_PRICING',
                mode: 'REVISION',
                revisionId: preferredPaymentProviderRef.revisionId,
              } as const,
            ]
          : []),
        {
          key: 'payment_provider_active',
          family: 'PAYMENT_PROVIDER_PRICING',
          mode: 'ACTIVE',
          scopeType: 'GLOBAL',
          scopeId: null,
        },
      ],
    };

    const response = await this.pricingHttpService.resolveMany(request);

    const announcementRevision = this.pickResolvedRevision<AnnouncementPricingRules>(
      response.results.announcement_preferred,
      response.results.announcement_active,
      'ANNOUNCEMENT_PRICING',
    );
    const paymentProviderRevision = this.pickResolvedRevision<PaymentProviderPricingRules>(
      response.results.payment_provider_preferred,
      response.results.payment_provider_active,
      'PAYMENT_PROVIDER_PRICING',
    );

    return {
      announcement: {
        ref: this.toPricingRef(announcementRevision),
        rules: announcementRevision.rules as AnnouncementPricingRules,
      },
      paymentProvider: {
        ref: this.toPricingRef(paymentProviderRevision),
        rules: paymentProviderRevision.rules as PaymentProviderPricingRules,
      },
      pricingRefs: [
        this.toPricingRef(announcementRevision),
        this.toPricingRef(paymentProviderRevision),
      ],
    };
  }

  private pickResolvedRevision<T>(
    preferredResult: unknown,
    activeResult: unknown,
    family: PricingRevisionRef['family'],
  ): PricingRevisionDetail {
    const preferredRevision = this.extractFoundRevision(preferredResult, family);
    if (preferredRevision) {
      return preferredRevision;
    }

    const activeRevision = this.extractFoundRevision(activeResult, family);
    if (activeRevision) {
      return activeRevision;
    }

    throw new NotFoundException(`No pricing revision found for ${family}`);
  }

  private extractFoundRevision(
    result: unknown,
    family: PricingRevisionRef['family'],
  ): PricingRevisionDetail | null {
    if (!this.isRecord(result) || result.family !== family || result.found !== true) {
      return null;
    }

    const revision = result.revision;
    return this.isPricingRevisionDetail(revision) ? revision : null;
  }

  private resolveTierByBaseAmount(
    rules: AnnouncementPricingRules,
    baseAmount: number,
    categoryId?: string,
  ): ApplicableTier {
    const matchingTier = rules.tiers.find((tier) =>
      this.isWithinRange(baseAmount, tier.default.minValueFcfa, tier.default.maxValueFcfa),
    );

    if (!matchingTier) {
      throw new NotFoundException(`No pricing tier found for amount ${baseAmount}`);
    }

    const categoryOverride = categoryId
      ? matchingTier.byCategory.find((entry) => entry.categoryId === categoryId)
      : undefined;

    return {
      min: matchingTier.default.minValueFcfa,
      max: matchingTier.default.maxValueFcfa,
      percentage: categoryOverride?.platformPercent ?? matchingTier.default.platformPercent,
    };
  }

  private resolveTierFromPublicPrice(
    rules: AnnouncementPricingRules,
    publicPrice: number,
    categoryId?: string,
  ): ApplicableTier {
    for (const tier of rules.tiers) {
      const categoryOverride = categoryId
        ? tier.byCategory.find((entry) => entry.categoryId === categoryId)
        : undefined;
      const percentage = categoryOverride?.platformPercent ?? tier.default.platformPercent;
      const sellerCandidate = this.toCurrency(publicPrice / (1 + percentage / 100));

      if (this.isWithinRange(sellerCandidate, tier.default.minValueFcfa, tier.default.maxValueFcfa)) {
        return {
          min: tier.default.minValueFcfa,
          max: tier.default.maxValueFcfa,
          percentage,
        };
      }
    }

    throw new NotFoundException(`No pricing tier could be derived from final price ${publicPrice}`);
  }

  private findPricingRef(
    pricingRefs: unknown,
    family: PricingRevisionRef['family'],
  ): PricingRevisionRef | undefined {
    if (!Array.isArray(pricingRefs)) {
      return undefined;
    }

    return pricingRefs.find((entry): entry is PricingRevisionRef => {
      if (!this.isRecord(entry)) {
        return false;
      }

      return (
        entry.family === family &&
        typeof entry.revisionId === 'string' &&
        (entry.scopeType === 'GLOBAL' || entry.scopeType === 'AGENCY') &&
        (entry.scopeId === null || typeof entry.scopeId === 'string')
      );
    });
  }

  private toPricingRef(revision: PricingRevisionDetail): PricingRevisionRef {
    return {
      family: revision.family,
      revisionId: revision.id,
      scopeType: revision.scopeType,
      scopeId: revision.scopeId,
    };
  }

  private normalizePriceDisplayMode(mode: AnnouncementPriceDisplayMode | string): AnnouncementPriceDisplayMode {
    return mode === 'with_commission' ? 'with_commission' : 'without_commission';
  }

  private toCurrency(value: number): number {
    return Math.round(value);
  }

  private isWithinRange(value: number, min: number, max: number | null): boolean {
    return value >= min && (max === null || value < max);
  }

  private isPricingRevisionDetail(value: unknown): value is PricingRevisionDetail {
    return (
      this.isRecord(value) &&
      typeof value.id === 'string' &&
      typeof value.family === 'string' &&
      (value.scopeType === 'GLOBAL' || value.scopeType === 'AGENCY') &&
      (value.scopeId === null || typeof value.scopeId === 'string') &&
      typeof value.revision === 'number' &&
      this.isRecord(value.rules)
    );
  }

  private isRecord(value: unknown): value is Record<string, any> {
    return typeof value === 'object' && value !== null;
  }

  private getCacheKey(
    price: number,
    discount: number,
    priceDisplayMode: AnnouncementPriceDisplayMode | string,
    categoryId?: string,
    pricingRefs?: unknown,
  ): string {
    const refsKey = Array.isArray(pricingRefs) ? JSON.stringify(pricingRefs) : 'no-pricing-refs';

    return JSON.stringify({
      price,
      discount,
      priceDisplayMode,
      categoryId: categoryId || null,
      pricingRefs: refsKey,
    });
  }
}
