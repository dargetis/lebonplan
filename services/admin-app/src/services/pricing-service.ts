import { ANNOUNCEMENTS_SERVICE_URL, LOGISTICS_SERVICE_URL, PAYMENTS_SERVICE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';
import {
  AgencyRoutePricingRules,
  AnnouncementPricingRules,
  Category,
  InitializeDefaultPricingResponse,
  PaymentProviderPricingRules,
  PricingFamily,
  PricingRulesByFamily,
  PricingRevisionDetail,
  PricingRevisionPicker,
  PricingScopeType,
  PayoutProviderPricingRules,
  RelayPointPricingRules,
  TransporterPricingRules,
} from '@/models';

export const GLOBAL_PRICING_FAMILIES: PricingFamily[] = [
  'ANNOUNCEMENT_PRICING',
  'PAYMENT_PROVIDER_PRICING',
  'TRANSPORTER_PRICING',
  'RELAY_POINT_PRICING',
  'PAYOUT_PROVIDER_PRICING',
];

export const PRICING_FAMILY_LABELS: Record<PricingFamily, string> = {
  ANNOUNCEMENT_PRICING: 'Pricing annonce',
  PAYMENT_PROVIDER_PRICING: 'Frais de paiement',
  TRANSPORTER_PRICING: 'Pricing transporteur',
  RELAY_POINT_PRICING: 'Pricing point relais',
  AGENCY_ROUTE_PRICING: 'Pricing agence',
  PAYOUT_PROVIDER_PRICING: 'Frais de payout',
};

export const EMPTY_PRICING_RULES: PricingRulesByFamily = {
  ANNOUNCEMENT_PRICING: {
    currency: 'XAF',
    tiers: [],
  } satisfies AnnouncementPricingRules,
  PAYMENT_PROVIDER_PRICING: {
    currency: 'XAF',
    providers: [],
  } satisfies PaymentProviderPricingRules,
  TRANSPORTER_PRICING: {
    currency: 'XAF',
    distanceUnit: 'KM',
    tiers: [],
  } satisfies TransporterPricingRules,
  RELAY_POINT_PRICING: {
    currency: 'XAF',
    tiers: [],
  } satisfies RelayPointPricingRules,
  AGENCY_ROUTE_PRICING: {
    currency: 'XAF',
    routeKey: '',
    packageTypes: [],
  } satisfies AgencyRoutePricingRules,
  PAYOUT_PROVIDER_PRICING: {
    currency: 'XAF',
    minimumPayoutFcfa: 0,
    providers: [],
  } satisfies PayoutProviderPricingRules,
};

type ScopeParams = {
  family: PricingFamily;
  scopeType: PricingScopeType;
  scopeId?: string | null;
  scopeDetail?: string | null;
};

const buildScopeQuery = ({ family, scopeType, scopeId, scopeDetail }: ScopeParams): URLSearchParams => {
  const params = new URLSearchParams({
    family,
    scopeType,
  });

  if (scopeType === 'AGENCY' && scopeId) {
    params.set('scopeId', scopeId);
  }

  if (scopeDetail) {
    params.set('scopeDetail', scopeDetail);
  }

  return params;
};

export const getPricingRevisionPicker = async (
  params: ScopeParams,
): Promise<PricingRevisionPicker> => {
  const query = buildScopeQuery(params).toString();
  const response = await axiosInstance.get(`${PAYMENTS_SERVICE_URL}/pricing/revisions?${query}`);
  return response.data;
};

export const getPublishedPricingRevision = async (
  params: ScopeParams,
): Promise<PricingRevisionDetail> => {
  const query = buildScopeQuery(params).toString();
  const response = await axiosInstance.get(`${PAYMENTS_SERVICE_URL}/pricing/active?${query}`);
  return response.data;
};

export const getPricingRevision = async (id: string): Promise<PricingRevisionDetail> => {
  const response = await axiosInstance.get(`${PAYMENTS_SERVICE_URL}/pricing/revisions/${id}`);
  return response.data;
};

export const createPricingRevision = async (
  params: ScopeParams & { rules: PricingRulesByFamily[PricingFamily] },
): Promise<PricingRevisionDetail> => {
  const response = await axiosInstance.post(`${PAYMENTS_SERVICE_URL}/pricing/revisions`, {
    family: params.family,
    scopeType: params.scopeType,
    scopeId: params.scopeId ?? undefined,
    scopeDetail: params.scopeDetail ?? undefined,
    rules: params.rules,
  });

  return response.data;
};

export const updatePricingRevision = async (
  id: string,
  rules: PricingRulesByFamily[PricingFamily],
): Promise<PricingRevisionDetail> => {
  const response = await axiosInstance.patch(`${PAYMENTS_SERVICE_URL}/pricing/revisions/${id}`, {
    rules,
  });

  return response.data;
};

export const publishPricingRevision = async (id: string): Promise<PricingRevisionDetail> => {
  const response = await axiosInstance.post(`${PAYMENTS_SERVICE_URL}/pricing/revisions/${id}/publish`);
  return response.data;
};

export const archivePricingRevision = async (id: string): Promise<PricingRevisionDetail> => {
  const response = await axiosInstance.post(`${PAYMENTS_SERVICE_URL}/pricing/revisions/${id}/archive`);
  return response.data;
};

export const initializeDefaultPricing = async (
  erase: boolean,
): Promise<InitializeDefaultPricingResponse> => {
  const response = await axiosInstance.post(
    `${PAYMENTS_SERVICE_URL}/pricing/admin/initialize-defaults?erase=${erase}`,
    { erase },
  );

  return response.data;
};

export const getMyAgency = async (): Promise<{ id: string; name: string }> => {
  const response = await axiosInstance.get(`${LOGISTICS_SERVICE_URL}/agencies/me`);
  return response.data;
};

export const getAnnouncementCategories = async (): Promise<Category[]> => {
  const response = await axiosInstance.get(`${ANNOUNCEMENTS_SERVICE_URL}/categories`);
  const raw = response.data?.data ?? response.data;
  const flatten = (nodes: any[]): Category[] =>
    nodes.flatMap((node) => [
      {
        id: node.id,
        name: node.name,
        description: node.description,
        image: node.image,
        parentId: node.parentId,
        createdAt: node.createdAt,
        updatedAt: node.updatedAt,
      },
      ...(Array.isArray(node.children) ? flatten(node.children) : []),
    ]);

  return Array.isArray(raw) ? flatten(raw) : [];
};
