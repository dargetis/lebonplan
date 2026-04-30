export const PRICING_FAMILIES = [
  'ANNOUNCEMENT_PRICING',
  'PAYMENT_PROVIDER_PRICING',
  'TRANSPORTER_PRICING',
  'RELAY_POINT_PRICING',
  'AGENCY_ROUTE_PRICING',
  'PAYOUT_PROVIDER_PRICING',
] as const;

export const PRICING_SCOPE_TYPES = ['GLOBAL', 'AGENCY'] as const;

export const PRICING_VERSION_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;

export type PricingFamily = (typeof PRICING_FAMILIES)[number];
export type PricingScopeType = (typeof PRICING_SCOPE_TYPES)[number];
export type PricingVersionStatus = (typeof PRICING_VERSION_STATUSES)[number];

export type PricingVersionRef = {
  id: string;
  family: PricingFamily;
  scopeType: PricingScopeType;
  scopeId: string | null;
  version: number;
  status: PricingVersionStatus;
  createdBy: string;
  createdAt: Date;
  publishedAt: Date | null;
};

export type DefaultTier = {
  id: string;
  minValueFcfa: number;
  maxValueFcfa: number | null;
};

export type AnnouncementPricingRules = {
  currency: 'XAF';
  tiers: Array<{
    default: DefaultTier & {
      platformPercent: number;
    };
    byCategory: Array<{
      categoryId: string;
      platformPercent: number;
    }>;
  }>;
};

export type PaymentProviderPricingRules = {
  currency: 'XAF';
  providers: Array<{
    provider: 'MOMO' | 'OM';
    paymentPercent: number;
  }>;
};

export type TransporterPricingRules = {
  currency: 'XAF';
  distanceUnit: 'KM';
  tiers: Array<{
    default: DefaultTier & {
      pricePerKmFcfa: number;
    };
    byCategory: Array<{
      categoryId: string;
      pricePerKmFcfa: number;
    }>;
  }>;
};

export type RelayPointPricingRules = {
  currency: 'XAF';
  tiers: Array<{
    default: DefaultTier & {
      relayPercent: number;
    };
    byCategory: Array<{
      categoryId: string;
      relayPercent: number;
    }>;
  }>;
};

export type AgencyRoutePricingRules = {
  currency: 'XAF';
  routeKey: string;
  packageTypes: Array<{
    packageType: 'FRAGILE' | 'HEAVY' | 'BULKY';
    tiers: Array<{
      default: DefaultTier & {
        agencyPercent: number;
      };
      byCategory: Array<{
        categoryId: string;
        agencyPercent: number;
      }>;
    }>;
  }>;
};

export type PayoutProviderPricingRules = {
  currency: 'XAF';
  minimumPayoutFcfa: number;
  providers: Array<{
    provider: 'MOMO' | 'OM';
    payoutPercent: number;
  }>;
};

export type PricingRulesByFamily = {
  ANNOUNCEMENT_PRICING: AnnouncementPricingRules;
  PAYMENT_PROVIDER_PRICING: PaymentProviderPricingRules;
  TRANSPORTER_PRICING: TransporterPricingRules;
  RELAY_POINT_PRICING: RelayPointPricingRules;
  AGENCY_ROUTE_PRICING: AgencyRoutePricingRules;
  PAYOUT_PROVIDER_PRICING: PayoutProviderPricingRules;
};

export type PricingRules = PricingRulesByFamily[PricingFamily];
