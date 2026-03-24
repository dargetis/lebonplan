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
export type PricingRevisionStatus = (typeof PRICING_VERSION_STATUSES)[number];

export type PricingDefaultTier = {
  id: string;
  minValueFcfa: number;
  maxValueFcfa: number | null;
};

export type AnnouncementPricingRules = {
  currency: 'XAF';
  tiers: Array<{
    default: PricingDefaultTier & {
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
    default: PricingDefaultTier & {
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
    default: PricingDefaultTier & {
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
      default: PricingDefaultTier & {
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

export type PricingRevisionRef = {
  family: PricingFamily;
  revisionId: string;
  scopeType: PricingScopeType;
  scopeId: string | null;
};

export type AnnouncementPriceDisplayMode =
  | 'without_commission'
  | 'with_commission';

export const PRICING_RESOLVE_MODES = ['ACTIVE', 'REVISION'] as const;

export type PricingResolveMode = (typeof PRICING_RESOLVE_MODES)[number];

export type PricingResolveQuery =
  | {
      key: string;
      family: PricingFamily;
      mode: 'ACTIVE';
      scopeType: PricingScopeType;
      scopeId: string | null;
    }
  | {
      key: string;
      family: PricingFamily;
      mode: 'REVISION';
      revisionId: string;
    };

export type PricingResolveResult =
  | {
      key: string;
      family: PricingFamily;
      mode: PricingResolveMode;
      found: false;
    }
  | {
      key: string;
      family: PricingFamily;
      mode: PricingResolveMode;
      found: true;
      revision: PricingRevisionDetail;
    };

export type PricingResolveManyRequest = {
  queries: PricingResolveQuery[];
};

export type PricingResolveManyResponse = {
  results: Record<string, PricingResolveResult>;
};

export type PricingRevisionSummary = {
  id: string;
  family: PricingFamily;
  scopeType: PricingScopeType;
  scopeId: string | null;
  revision: number;
  status: PricingRevisionStatus;
  createdAt: string | Date;
  createdBy: string;
  updatedAt: string | Date;
  updatedBy: string;
  publishedAt: string | Date | null;
  publishedBy: string | null;
};

export type PricingRevisionDetail = PricingRevisionSummary & {
  rules: PricingRules;
};

export type PricingRevisionPicker = {
  publishedRevisionId: string | null;
  revisions: PricingRevisionSummary[];
};

export type InitializeDefaultPricingResponse = {
  mode: 'INITIALIZE' | 'RESET';
  deletedVersionsCount: number;
  createdVersions: PricingRevisionSummary[];
  warning?: string;
};
