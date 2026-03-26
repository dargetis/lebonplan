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
export const PRICING_PACKAGE_TYPES = ['FRAGILE', 'HEAVY', 'BULKY'] as const;
export const PRICING_SCOPE_SEPARATOR = '~';

export type PricingFamily = (typeof PRICING_FAMILIES)[number];
export type PricingScopeType = (typeof PRICING_SCOPE_TYPES)[number];
export type PricingRevisionStatus = (typeof PRICING_VERSION_STATUSES)[number];
export type PricingPackageType = (typeof PRICING_PACKAGE_TYPES)[number];

export type PricingScopeObject = {
  scopeType: PricingScopeType;
  scopeId?: string | null;
  scopeDetail?: string | null;
};

const normalizeRouteCityName = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const normalizeCountryCode = (value: string): string =>
  value.trim().toLowerCase().replace(/[^a-z]/g, '');

const assertScopeSegment = (value: string, field: string): string => {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${field} cannot be empty`);
  }
  if (trimmed.includes(PRICING_SCOPE_SEPARATOR)) {
    throw new Error(`${field} cannot contain ${PRICING_SCOPE_SEPARATOR}`);
  }
  return trimmed;
};

export const serializePricingScope = ({
  scopeType,
  scopeId,
  scopeDetail,
}: PricingScopeObject): string => {
  if (scopeType === 'GLOBAL') {
    if (scopeId || scopeDetail) {
      throw new Error('GLOBAL scope cannot contain scopeId or scopeDetail');
    }
    return 'GLOBAL';
  }

  const normalizedScopeId = assertScopeSegment(scopeId ?? '', 'scopeId');
  if (!scopeDetail) {
    return `${scopeType}${PRICING_SCOPE_SEPARATOR}${normalizedScopeId}`;
  }

  const normalizedScopeDetail = assertScopeSegment(scopeDetail, 'scopeDetail');
  return `${scopeType}${PRICING_SCOPE_SEPARATOR}${normalizedScopeId}${PRICING_SCOPE_SEPARATOR}${normalizedScopeDetail}`;
};

export const parsePricingScope = (scope: string): PricingScopeObject => {
  const parts = scope.split(PRICING_SCOPE_SEPARATOR);
  if (parts.length === 1) {
    const [scopeType] = parts;
    if (scopeType !== 'GLOBAL') {
      throw new Error(`Invalid pricing scope: ${scope}`);
    }
    return { scopeType: 'GLOBAL' };
  }

  if (parts.length === 2) {
    const [scopeType, scopeId] = parts;
    if (!PRICING_SCOPE_TYPES.includes(scopeType as PricingScopeType)) {
      throw new Error(`Invalid pricing scopeType in scope: ${scope}`);
    }
    return {
      scopeType: scopeType as PricingScopeType,
      scopeId,
    };
  }

  if (parts.length === 3) {
    const [scopeType, scopeId, scopeDetail] = parts;
    if (!PRICING_SCOPE_TYPES.includes(scopeType as PricingScopeType)) {
      throw new Error(`Invalid pricing scopeType in scope: ${scope}`);
    }
    return {
      scopeType: scopeType as PricingScopeType,
      scopeId,
      scopeDetail,
    };
  }

  throw new Error(`Invalid pricing scope: ${scope}`);
};

export const buildRouteKeySegment = (countryCode: string, cityNameInEnglish: string): string => {
  const normalizedCountryCode = normalizeCountryCode(countryCode);
  const normalizedCityName = normalizeRouteCityName(cityNameInEnglish);

  if (!normalizedCountryCode || !normalizedCityName) {
    throw new Error('countryCode and cityNameInEnglish are required to build a route key segment');
  }

  return `${normalizedCountryCode}:${normalizedCityName}`;
};

export const normalizeSymmetricRouteKey = (value: string): string => {
  const segments = value
    .split('|')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => {
      const [countryCode = '', cityName = ''] = segment.split(':', 2);
      return buildRouteKeySegment(countryCode, cityName);
    })
    .sort();

  if (segments.length < 2) {
    throw new Error('routeKey must contain at least two segments formatted as countrycode:cityname');
  }

  return segments.join('|');
};

export const buildSymmetricRouteKey = (
  left: { countryCode: string; cityNameInEnglish: string },
  right: { countryCode: string; cityNameInEnglish: string },
): string =>
  normalizeSymmetricRouteKey(
    `${buildRouteKeySegment(left.countryCode, left.cityNameInEnglish)}|${buildRouteKeySegment(
      right.countryCode,
      right.cityNameInEnglish,
    )}`,
  );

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
    packageType: PricingPackageType;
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
  scopeDetail?: string | null;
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
      scopeDetail?: string | null;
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
  scopeDetail?: string | null;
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
