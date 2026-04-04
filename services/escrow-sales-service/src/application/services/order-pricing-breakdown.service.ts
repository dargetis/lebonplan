import { Injectable } from '@nestjs/common';
import type {
  AnnouncementPricingRules,
  PricingResolveManyRequest,
  PricingResolveResult,
  PricingRevisionDetail,
  PricingRevisionRef,
} from '@lebonplan/shared-pricing';
import { OrderItem } from '../../domain/entities/order-item.entity';
import { PricingKafkaService } from '../../infrastructure/services/pricing.kafka.service';

type ItemPricingBreakdown = {
  sellerId: string;
  announceId: string;
  quantity: number;
  sellerReceivesUnitPriceInCents: number;
  announcementCommissionUnitPriceInCents: number;
};

@Injectable()
export class OrderPricingBreakdownService {
  constructor(private readonly pricingHttpService: PricingKafkaService) {}

  async calculate(items: OrderItem[]): Promise<{
    itemBreakdowns: ItemPricingBreakdown[];
    sellerNetAmounts: Map<string, number>;
    platformAnnouncementFees: Map<string, number>;
  }> {
    const announcementRefs = this.collectAnnouncementPricingRefs(items);
    const revisionsById = announcementRefs.length
      ? await this.resolveAnnouncementPricingRevisions(announcementRefs)
      : new Map<string, PricingRevisionDetail>();

    const itemBreakdowns = items.map((item) => {
      const pricingRef = this.findPricingRef(item.metadata?.pricingRefs, 'ANNOUNCEMENT_PRICING');
      const revision = pricingRef ? revisionsById.get(pricingRef.revisionId) : undefined;
      const { sellerReceivesUnitPriceInCents, announcementCommissionUnitPriceInCents } =
        this.computeAnnouncementBreakdown(item, revision);

      return {
        sellerId: item.sellerId,
        announceId: item.announceId,
        quantity: item.quantity,
        sellerReceivesUnitPriceInCents,
        announcementCommissionUnitPriceInCents,
      };
    });

    const sellerNetAmounts = new Map<string, number>();
    const platformAnnouncementFees = new Map<string, number>();

    for (const itemBreakdown of itemBreakdowns) {
      sellerNetAmounts.set(
        itemBreakdown.sellerId,
        (sellerNetAmounts.get(itemBreakdown.sellerId) ?? 0) +
          itemBreakdown.sellerReceivesUnitPriceInCents * itemBreakdown.quantity,
      );

      platformAnnouncementFees.set(
        itemBreakdown.sellerId,
        (platformAnnouncementFees.get(itemBreakdown.sellerId) ?? 0) +
          itemBreakdown.announcementCommissionUnitPriceInCents * itemBreakdown.quantity,
      );
    }

    return {
      itemBreakdowns,
      sellerNetAmounts,
      platformAnnouncementFees,
    };
  }

  private collectAnnouncementPricingRefs(items: OrderItem[]): PricingRevisionRef[] {
    const refs = new Map<string, PricingRevisionRef>();

    for (const item of items) {
      const ref = this.findPricingRef(item.metadata?.pricingRefs, 'ANNOUNCEMENT_PRICING');
      if (ref) {
        refs.set(ref.revisionId, ref);
      }
    }

    return Array.from(refs.values());
  }

  private async resolveAnnouncementPricingRevisions(
    refs: PricingRevisionRef[],
  ): Promise<Map<string, PricingRevisionDetail>> {
    const request: PricingResolveManyRequest = {
      queries: refs.map((ref, index) => ({
        key: `announcement_${index}`,
        family: 'ANNOUNCEMENT_PRICING',
        mode: 'REVISION',
        revisionId: ref.revisionId,
      })),
    };

    const response = await this.pricingHttpService.resolveMany(request);
    const revisions = new Map<string, PricingRevisionDetail>();

    for (const result of Object.values(response.results) as PricingResolveResult[]) {
      if (result.found && result.family === 'ANNOUNCEMENT_PRICING') {
        revisions.set(result.revision.id, result.revision);
      }
    }

    return revisions;
  }

  private computeAnnouncementBreakdown(
    item: OrderItem,
    revision?: PricingRevisionDetail,
  ): {
    sellerReceivesUnitPriceInCents: number;
    announcementCommissionUnitPriceInCents: number;
  } {
    if (!revision) {
      return {
        sellerReceivesUnitPriceInCents: item.unitPrice,
        announcementCommissionUnitPriceInCents: 0,
      };
    }

    const rules = revision.rules as AnnouncementPricingRules;
    const categoryId =
      typeof item.metadata?.categoryId === 'string' ? item.metadata.categoryId : undefined;
    const finalPublicPriceFcfa = Math.round(item.unitPrice / 100);
    const tierPercentage = this.resolveTierPercentage(rules, finalPublicPriceFcfa, categoryId);
    const sellerReceivesFcfa = this.toCurrency(finalPublicPriceFcfa / (1 + tierPercentage / 100));
    const announcementCommissionFcfa = this.toCurrency(finalPublicPriceFcfa - sellerReceivesFcfa);

    return {
      sellerReceivesUnitPriceInCents: sellerReceivesFcfa * 100,
      announcementCommissionUnitPriceInCents: announcementCommissionFcfa * 100,
    };
  }

  private resolveTierPercentage(
    rules: AnnouncementPricingRules,
    publicPriceFcfa: number,
    categoryId?: string,
  ): number {
    const tier =
      rules.tiers.find(({ default: defaultTier }) => {
        const min = defaultTier.minValueFcfa;
        const max = defaultTier.maxValueFcfa;
        return publicPriceFcfa >= min && (max === null || publicPriceFcfa <= max);
      }) ?? rules.tiers[rules.tiers.length - 1];

    if (!tier) {
      return 0;
    }

    const categoryTier = categoryId
      ? tier.byCategory.find((entry) => entry.categoryId === categoryId)
      : undefined;

    return categoryTier?.platformPercent ?? tier.default.platformPercent;
  }

  private findPricingRef(
    pricingRefs: unknown,
    family: PricingRevisionRef['family'],
  ): PricingRevisionRef | null {
    if (!Array.isArray(pricingRefs)) {
      return null;
    }

    const ref = pricingRefs.find((candidate) => {
      if (!candidate || typeof candidate !== 'object') {
        return false;
      }

      const typedCandidate = candidate as Record<string, unknown>;
      return typedCandidate.family === family && typeof typedCandidate.revisionId === 'string';
    }) as Record<string, unknown> | undefined;

    if (!ref) {
      return null;
    }

    return {
      family,
      revisionId: String(ref.revisionId),
      scopeType: String(ref.scopeType ?? 'GLOBAL') as PricingRevisionRef['scopeType'],
      scopeId: ref.scopeId == null ? null : String(ref.scopeId),
    };
  }

  private toCurrency(value: number): number {
    return Math.round(value);
  }
}
