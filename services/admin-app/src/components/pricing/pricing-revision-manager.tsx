'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useCustom, useCustomMutation } from '@refinedev/core';
import {
  Archive,
  FilePlus2,
  GitBranchPlus,
  RefreshCw,
  Save,
  Send,
} from 'lucide-react';
import {
  Category,
  PricingFamily,
  PricingRevisionDetail,
  PricingRevisionPicker,
  PricingRulesByFamily,
  PricingScopeType,
} from '@/models';
import { ANNOUNCEMENTS_SERVICE_URL, PAYMENTS_SERVICE_URL } from '@/config/services';
import { normalizeSymmetricRouteKey } from '@lebonplan/shared-pricing';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AnnouncementPricingEditor } from './announcement-pricing-editor';
import { PaymentProviderPricingEditor } from './payment-provider-pricing-editor';
import { TransporterPricingEditor } from './transporter-pricing-editor';
import { RelayPointPricingEditor } from './relay-point-pricing-editor';
import { AgencyRoutePricingEditor } from './agency-route-pricing-editor';
import { PayoutProviderPricingEditor } from './payout-provider-pricing-editor';
import { normalizeTierRows } from './pricing-editor-utils';

type PricingRevisionManagerProps = {
  family: PricingFamily;
  scopeType: PricingScopeType;
  scopeId?: string | null;
  refreshToken?: number;
};

const EMPTY_PRICING_RULES: PricingRulesByFamily = {
  ANNOUNCEMENT_PRICING: {
    currency: 'XAF',
    tiers: [],
  },
  PAYMENT_PROVIDER_PRICING: {
    currency: 'XAF',
    providers: [],
  },
  TRANSPORTER_PRICING: {
    currency: 'XAF',
    distanceUnit: 'KM',
    tiers: [],
  },
  RELAY_POINT_PRICING: {
    currency: 'XAF',
    tiers: [],
  },
  AGENCY_ROUTE_PRICING: {
    currency: 'XAF',
    routes: [
      {
        routeKey: '',
        tiers: [],
      },
    ],
  },
  PAYOUT_PROVIDER_PRICING: {
    currency: 'XAF',
    minimumPayoutFcfa: 0,
    providers: [],
  },
};

const PRICING_FAMILY_LABELS: Record<PricingFamily, string> = {
  ANNOUNCEMENT_PRICING: 'Pricing annonce',
  PAYMENT_PROVIDER_PRICING: 'Frais de paiement',
  TRANSPORTER_PRICING: 'Pricing transporteur',
  RELAY_POINT_PRICING: 'Pricing point relais',
  AGENCY_ROUTE_PRICING: 'Pricing agence',
  PAYOUT_PROVIDER_PRICING: 'Frais de payout',
};

const FAMILY_EDITOR_DESCRIPTION: Record<PricingFamily, string> = {
  ANNOUNCEMENT_PRICING:
    'Tu regles la commission LeBonPlan sur les annonces: par tranche de valeur du colis, avec possibilite de surcharge par categorie. Ce parametrage influence le montant acheteur et le net vendeur.',
  PAYMENT_PROVIDER_PRICING:
    'Tu regles les frais des APIs de paiement (MOMO/OM) en pourcentage. Les modules metier appliquent ensuite qui paie.',
  TRANSPORTER_PRICING:
    'Tu regles le cout transporteur des independants: FCFA par km, par tranche de valeur du colis, avec surcharge par categorie.',
  RELAY_POINT_PRICING:
    'Tu regles la remuneration des points relais: pourcentage par tranche de valeur du colis, avec surcharge par categorie.',
  AGENCY_ROUTE_PRICING:
    'Tu regles les tarifs agence dans une famille unique par agence, avec un onglet par itineraire et des overrides par categorie.',
  PAYOUT_PROVIDER_PRICING:
    'Tu regles les frais de retrait (payout) et le montant minimum de retrait par provider (MOMO/OM).',
};

const getEmptyRulesForFamily = <TFamily extends PricingFamily>(
  family: TFamily,
): PricingRulesByFamily[TFamily] => {
  switch (family) {
    case 'ANNOUNCEMENT_PRICING':
      return EMPTY_PRICING_RULES.ANNOUNCEMENT_PRICING as PricingRulesByFamily[TFamily];
    case 'PAYMENT_PROVIDER_PRICING':
      return EMPTY_PRICING_RULES.PAYMENT_PROVIDER_PRICING as PricingRulesByFamily[TFamily];
    case 'TRANSPORTER_PRICING':
      return EMPTY_PRICING_RULES.TRANSPORTER_PRICING as PricingRulesByFamily[TFamily];
    case 'RELAY_POINT_PRICING':
      return EMPTY_PRICING_RULES.RELAY_POINT_PRICING as PricingRulesByFamily[TFamily];
    case 'AGENCY_ROUTE_PRICING':
      return EMPTY_PRICING_RULES.AGENCY_ROUTE_PRICING as PricingRulesByFamily[TFamily];
    case 'PAYOUT_PROVIDER_PRICING':
      return EMPTY_PRICING_RULES.PAYOUT_PROVIDER_PRICING as PricingRulesByFamily[TFamily];
    default:
      return EMPTY_PRICING_RULES.AGENCY_ROUTE_PRICING as PricingRulesByFamily[TFamily];
  }
};

const cloneRules = <TFamily extends PricingFamily>(
  family: TFamily,
  rules?: PricingRulesByFamily[TFamily] | null,
): PricingRulesByFamily[TFamily] => {
  const fallback = getEmptyRulesForFamily(family);

  const source = rules ?? fallback;

  if (source === undefined) {
    return fallback;
  }

  return JSON.parse(JSON.stringify(source)) as PricingRulesByFamily[TFamily];
};

const formatDateTime = (value: string | Date | null) => {
  if (!value) {
    return 'Non publiee';
  }

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
};

const flattenCategories = (nodes: any[]): Category[] =>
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
    ...(Array.isArray(node.children) ? flattenCategories(node.children) : []),
  ]);

const getErrorMessage = (error: any, fallback: string): string =>
  error?.response?.data?.message ?? error?.message ?? fallback;

const normalizeRulesForSave = (
  family: PricingFamily,
  inputRules: PricingRulesByFamily[PricingFamily],
): PricingRulesByFamily[PricingFamily] => {
  const rules = cloneRules(family, inputRules);

  switch (family) {
    case 'ANNOUNCEMENT_PRICING': {
      const typedRules = rules as PricingRulesByFamily['ANNOUNCEMENT_PRICING'];
      return {
        ...typedRules,
        tiers: normalizeTierRows(typedRules.tiers),
      };
    }
    case 'TRANSPORTER_PRICING': {
      const typedRules = rules as PricingRulesByFamily['TRANSPORTER_PRICING'];
      return {
        ...typedRules,
        tiers: normalizeTierRows(typedRules.tiers),
      };
    }
    case 'RELAY_POINT_PRICING': {
      const typedRules = rules as PricingRulesByFamily['RELAY_POINT_PRICING'];
      return {
        ...typedRules,
        tiers: normalizeTierRows(typedRules.tiers),
      };
    }
    case 'AGENCY_ROUTE_PRICING': {
      const typedRules = rules as PricingRulesByFamily['AGENCY_ROUTE_PRICING'];
      return {
        ...typedRules,
        routes: typedRules.routes.map((route) => ({
          ...route,
          routeKey: route.routeKey ? normalizeSymmetricRouteKey(route.routeKey) : route.routeKey,
          tiers: normalizeTierRows(route.tiers),
        })),
      };
    }
    default:
      return rules;
  }
};

const hasAtLeastOneConfiguredAgencyRoute = (
  family: PricingFamily,
  inputRules: PricingRulesByFamily[PricingFamily],
): boolean => {
  if (family !== 'AGENCY_ROUTE_PRICING') {
    return true;
  }

  const typedRules = inputRules as PricingRulesByFamily['AGENCY_ROUTE_PRICING'];
  return typedRules.routes.some((route) => route.routeKey.trim().length > 0);
};

const buildRevisionPickerUrl = (
  family: PricingFamily,
  scopeType: PricingScopeType,
  scopeId?: string | null,
): string => {
  const params = new URLSearchParams({ family, scopeType });
  if (scopeType === 'AGENCY' && scopeId) {
    params.set('scopeId', scopeId);
  }
  return `${PAYMENTS_SERVICE_URL}/pricing/revisions?${params.toString()}`;
};

export const PricingRevisionManager: React.FC<PricingRevisionManagerProps> = ({
  family,
  scopeType,
  scopeId,
  refreshToken = 0,
}) => {
  const { mutate: customMutation } = useCustomMutation();
  const [selectedRevisionId, setSelectedRevisionId] = useState('');
  const [rules, setRules] = useState<PricingRulesByFamily[PricingFamily]>(
    cloneRules(family, EMPTY_PRICING_RULES[family]),
  );
  const rulesRef = React.useRef<PricingRulesByFamily[PricingFamily]>(
    cloneRules(family, EMPTY_PRICING_RULES[family]),
  );
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isResetScopeConfirmOpen, setIsResetScopeConfirmOpen] = useState(false);

  const updateRules = React.useCallback((nextRules: PricingRulesByFamily[PricingFamily]) => {
    rulesRef.current = nextRules;
    setRules(nextRules);
  }, []);

  const pickerUrl = useMemo(
    () => buildRevisionPickerUrl(family, scopeType, scopeId),
    [family, scopeType, scopeId, refreshToken],
  );

  const { result: pickerResult, query: pickerQuery } = useCustom<PricingRevisionPicker>({
    url: pickerUrl,
    method: 'get',
    queryOptions: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  });

  const picker = pickerResult?.data ?? null;

  const { result: categoriesResult } = useCustom<any>({
    url: `${ANNOUNCEMENTS_SERVICE_URL}/categories`,
    method: 'get',
    queryOptions: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  });

  const categories = useMemo<Category[]>(() => {
    const raw = categoriesResult?.data?.data ?? categoriesResult?.data;
    return Array.isArray(raw) ? flattenCategories(raw) : [];
  }, [categoriesResult]);

  useEffect(() => {
    const nextRules = cloneRules(family, EMPTY_PRICING_RULES[family]);
    updateRules(nextRules);
    setValidationErrors([]);
    setSelectedRevisionId('');
    setActionError(null);
    void pickerQuery.refetch();
  }, [family, scopeType, scopeId, refreshToken, pickerQuery.refetch, updateRules]);

  useEffect(() => {
    if (!picker) {
      return;
    }

    const revisions = picker.revisions ?? [];
    if (revisions.length === 0) {
      if (selectedRevisionId) {
        setSelectedRevisionId('');
      }
      return;
    }

    if (selectedRevisionId && revisions.some((revision) => revision.id === selectedRevisionId)) {
      return;
    }

    const nextRevisionId = picker.publishedRevisionId ?? revisions[0]?.id ?? '';
    if (nextRevisionId !== selectedRevisionId) {
      setSelectedRevisionId(nextRevisionId);
    }
  }, [picker, selectedRevisionId]);

  const revisionUrl = selectedRevisionId
    ? `${PAYMENTS_SERVICE_URL}/pricing/revisions/${selectedRevisionId}`
    : '';

  const { result: revisionResult, query: revisionQuery } = useCustom<PricingRevisionDetail>({
    url: revisionUrl,
    method: 'get',
    queryOptions: {
      enabled: !!selectedRevisionId,
      refetchOnWindowFocus: false,
      retry: false,
    },
  });

  const selectedRevision = selectedRevisionId ? revisionResult?.data ?? null : null;

  useEffect(() => {
    if (selectedRevision) {
      updateRules(
        cloneRules(family, selectedRevision.rules as PricingRulesByFamily[PricingFamily]),
      );
    } else if (!selectedRevisionId) {
      updateRules(cloneRules(family, EMPTY_PRICING_RULES[family]));
    }
  }, [family, selectedRevision, selectedRevisionId, updateRules]);

  const runMutation = React.useCallback(
    function executeCustomMutation<TData>(params: {
      url: string;
      method: 'post' | 'patch';
      values: Record<string, unknown>;
    }) {
      return new Promise<TData>((resolve, reject) => {
        customMutation(params, {
          onSuccess: (response: any) => resolve(response?.data as TData),
          onError: reject,
        });
      });
    },
    [customMutation],
  );

  const loading =
    pickerQuery.isPending ||
    pickerQuery.isFetching ||
    (!!selectedRevisionId && (revisionQuery.isPending || revisionQuery.isFetching));

  const queryError =
    pickerQuery.error ??
    revisionQuery.error;

  const displayError = actionError ?? (queryError ? getErrorMessage(queryError, 'Chargement impossible.') : null);

  const handleRefresh = async () => {
    setActionError(null);
    await pickerQuery.refetch();
    if (selectedRevisionId) {
      await revisionQuery.refetch();
    }
  };

  const handleSelectRevision = async (revisionId: string) => {
    setActionError(null);
    setSelectedRevisionId(revisionId);
  };

  const handleCreateDraft = async () => {
    setBusy(true);
    setActionError(null);

    try {
      const normalizedRules = normalizeRulesForSave(family, rulesRef.current);
      const created = await runMutation<PricingRevisionDetail>({
        url: `${PAYMENTS_SERVICE_URL}/pricing/revisions`,
        method: 'post',
        values: {
          family,
          scopeType,
          scopeId: scopeId ?? undefined,
          rules: normalizedRules,
        },
      });

      setSelectedRevisionId(created.id);
      updateRules(cloneRules(family, created.rules as PricingRulesByFamily[PricingFamily]));
      await pickerQuery.refetch();
    } catch (error: any) {
      setActionError(getErrorMessage(error, 'Impossible de creer le brouillon.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedRevision || validationErrors.length > 0) {
      return;
    }

    setBusy(true);
    setActionError(null);

    try {
      const normalizedRules = normalizeRulesForSave(family, rulesRef.current);
      const updated = await runMutation<PricingRevisionDetail>({
        url: `${PAYMENTS_SERVICE_URL}/pricing/revisions/${selectedRevision.id}`,
        method: 'patch',
        values: { rules: normalizedRules },
      });

      updateRules(cloneRules(family, updated.rules as PricingRulesByFamily[PricingFamily]));
      await Promise.all([pickerQuery.refetch(), revisionQuery.refetch()]);
    } catch (error: any) {
      setActionError(getErrorMessage(error, 'Impossible d’enregistrer cette revision.'));
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedRevision) {
      return;
    }

    setBusy(true);
    setActionError(null);

    try {
      const published = await runMutation<PricingRevisionDetail>({
        url: `${PAYMENTS_SERVICE_URL}/pricing/revisions/${selectedRevision.id}/publish`,
        method: 'post',
        values: {},
      });

      setSelectedRevisionId(published.id);
      updateRules(cloneRules(family, published.rules as PricingRulesByFamily[PricingFamily]));
      await Promise.all([pickerQuery.refetch(), revisionQuery.refetch()]);
    } catch (error: any) {
      setActionError(getErrorMessage(error, 'Impossible de publier cette revision.'));
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async () => {
    if (!selectedRevision || selectedRevision.status === 'PUBLISHED') {
      return;
    }

    setBusy(true);
    setActionError(null);

    try {
      const archived = await runMutation<PricingRevisionDetail>({
        url: `${PAYMENTS_SERVICE_URL}/pricing/revisions/${selectedRevision.id}/archive`,
        method: 'post',
        values: {},
      });

      setSelectedRevisionId(archived.id);
      updateRules(cloneRules(family, archived.rules as PricingRulesByFamily[PricingFamily]));
      await Promise.all([pickerQuery.refetch(), revisionQuery.refetch()]);
    } catch (error: any) {
      setActionError(getErrorMessage(error, 'Impossible d’archiver cette revision.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResetScope = async () => {
    setIsResetScopeConfirmOpen(true);
  };

  const confirmResetScope = async () => {
    setBusy(true);
    setActionError(null);

    try {
      await runMutation({
        url: `${PAYMENTS_SERVICE_URL}/pricing/revisions/reset-scope`,
        method: 'post',
        values: {
          family,
          scopeType,
          scopeId: scopeId ?? undefined,
        },
      });

      setSelectedRevisionId('');
      updateRules(cloneRules(family, EMPTY_PRICING_RULES[family]));
      await pickerQuery.refetch();
    } catch (error: any) {
      setActionError(getErrorMessage(error, 'Impossible de reinitialiser cette famille pricing.'));
    } finally {
      setBusy(false);
      setIsResetScopeConfirmOpen(false);
    }
  };

  const selectedStatus = selectedRevision?.status ?? null;
  const isInitialAgencyEmptyState =
    family === 'AGENCY_ROUTE_PRICING' &&
    !loading &&
    !selectedRevision &&
    (picker?.revisions.length ?? 0) === 0;
  const createDraftDisabledReason =
    family === 'AGENCY_ROUTE_PRICING' && !hasAtLeastOneConfiguredAgencyRoute(family, rules)
      ? 'Renseigne d’abord le premier itineraire pour creer le brouillon initial.'
      : null;
  const createDraftDisabled = busy || !!createDraftDisabledReason;
  const saveDisabled = busy || selectedStatus !== 'DRAFT' || validationErrors.length > 0;
  const publishedDisabledReason =
    selectedStatus === 'PUBLISHED' ? 'Cette revision est deja la version publiee.' : null;
  const archiveDisabledReason =
    selectedStatus === 'PUBLISHED'
      ? 'Une revision publiee ne peut pas etre archivee directement. Publie une autre revision d’abord.'
      : null;

  const rulesEditor = useMemo(() => {
    const commonProps = {
      canEdit: selectedStatus === 'DRAFT',
      onValidationChange: setValidationErrors,
    };

    switch (family) {
      case 'ANNOUNCEMENT_PRICING':
        return (
          <AnnouncementPricingEditor
            rules={rules as PricingRulesByFamily['ANNOUNCEMENT_PRICING']}
            categories={categories}
            onChange={(next) => updateRules(next)}
            {...commonProps}
          />
        );
      case 'PAYMENT_PROVIDER_PRICING':
        return (
          <PaymentProviderPricingEditor
            rules={rules as PricingRulesByFamily['PAYMENT_PROVIDER_PRICING']}
            onChange={(next) => updateRules(next)}
            canEdit={selectedStatus === 'DRAFT'}
          />
        );
      case 'TRANSPORTER_PRICING':
        return (
          <TransporterPricingEditor
            rules={rules as PricingRulesByFamily['TRANSPORTER_PRICING']}
            categories={categories}
            onChange={(next) => updateRules(next)}
            {...commonProps}
          />
        );
      case 'RELAY_POINT_PRICING':
        return (
          <RelayPointPricingEditor
            rules={rules as PricingRulesByFamily['RELAY_POINT_PRICING']}
            categories={categories}
            onChange={(next) => updateRules(next)}
            {...commonProps}
          />
        );
      case 'AGENCY_ROUTE_PRICING':
        return (
          <AgencyRoutePricingEditor
            rules={rules as PricingRulesByFamily['AGENCY_ROUTE_PRICING']}
            categories={categories}
            onChange={(next) => updateRules(next)}
            {...commonProps}
          />
        );
      case 'PAYOUT_PROVIDER_PRICING':
        return (
          <PayoutProviderPricingEditor
            rules={rules as PricingRulesByFamily['PAYOUT_PROVIDER_PRICING']}
            onChange={(next) => updateRules(next)}
            canEdit={selectedStatus === 'DRAFT'}
          />
        );
      default:
        return null;
    }
  }, [categories, family, rules, selectedStatus]);

  const saveActions = (
    <div className="flex flex-wrap items-center gap-2">
      <button
        className="btn btn-outline btn-sm"
        onClick={() => void handleCreateDraft()}
        disabled={createDraftDisabled}
      >
        <FilePlus2 size={16} />
        Dupliquer
      </button>
      <button
        className="btn btn-primary btn-sm"
        onClick={() => void handleSaveDraft()}
        disabled={saveDisabled}
      >
        <Save size={16} />
        Enregistrer
      </button>
    </div>
  );

  const publishArchiveActions = (
    <div className="flex flex-wrap items-center gap-2">
      <button
        className="btn btn-primary btn-sm"
        onClick={() => void handlePublish()}
        disabled={busy || selectedStatus === 'PUBLISHED' || !selectedRevision}
      >
        <Send size={16} />
        Publier cette revision
      </button>
      <button
        className="btn btn-outline btn-sm"
        onClick={() => void handleArchive()}
        disabled={busy || selectedStatus === 'PUBLISHED' || !selectedRevision}
      >
        <Archive size={16} />
        Archiver cette revision
      </button>
    </div>
  );

  const fullActions = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {publishArchiveActions}
      {saveActions}
    </div>
  );

  if (isInitialAgencyEmptyState) {
    return (
      <section className="rounded-3xl border border-base-300 bg-base-100 shadow-sm">
        <div className="px-6 py-8 lg:px-10 lg:py-10">
          {displayError ? (
            <div className="alert alert-error mb-6">
              <span>{displayError}</span>
            </div>
          ) : null}

          <div className="mx-auto max-w-4xl rounded-[2rem] border border-dashed border-base-300 bg-base-100 px-6 py-8 text-center shadow-sm lg:px-10">
            <div className="mx-auto max-w-xl space-y-3">
              <p className="text-2xl font-semibold text-base-content">Crée ton premier tarif d’itineraire</p>
              <p className="text-sm leading-6 text-base-content/70">
                Commence par indiquer le premier itineraire a tarifer. Le brouillon initial contiendra un seul
                onglet, puis tu pourras dupliquer ou ajouter d’autres routes apres sa creation.
              </p>
            </div>

            <div className="mx-auto mt-8 max-w-3xl text-left">
              <AgencyRoutePricingEditor
                rules={rules as PricingRulesByFamily['AGENCY_ROUTE_PRICING']}
                categories={categories}
                canEdit
                canManageRouteTabs={false}
                onChange={(next) => updateRules(next as PricingRulesByFamily[PricingFamily])}
              />
            </div>

            <div className="mt-8 flex flex-col items-center gap-3">
              <button className="btn btn-primary" onClick={() => void handleCreateDraft()} disabled={createDraftDisabled}>
                <GitBranchPlus size={16} />
                Créer le premier brouillon
              </button>

              {createDraftDisabledReason ? (
                <p className="text-sm text-base-content/60">{createDraftDisabledReason}</p>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-base-300 bg-base-100 shadow-sm">
      <div className="flex flex-col gap-5 border-b border-base-300 px-6 py-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="badge badge-outline badge-primary">{scopeType}</div>
          <h2 className="text-2xl font-semibold">{PRICING_FAMILY_LABELS[family]}</h2>
          <p className="max-w-2xl text-sm text-base-content/70">{FAMILY_EDITOR_DESCRIPTION[family]}</p>
        </div>

        <div className="flex items-center gap-2">
          <button className="btn btn-outline btn-sm" onClick={() => void handleRefresh()} disabled={busy}>
            <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
            Rafraîchir
          </button>
          {family === 'AGENCY_ROUTE_PRICING' ? (
            <button className="btn btn-outline btn-sm" onClick={() => void handleResetScope()} disabled={busy}>
              Reset
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 px-6 py-6">
        <div className="space-y-4">
          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-semibold">Révision</span>
            </div>
            <select
              className="select select-bordered w-full"
              disabled={loading || busy || (picker?.revisions.length ?? 0) === 0}
              value={selectedRevisionId}
              onChange={(event) => void handleSelectRevision(event.target.value)}
            >
              {(picker?.revisions ?? []).map((revision) => (
                <option key={revision.id} value={revision.id}>
                  {`${revision.status} v${revision.revision} · modifiée le ${formatDateTime(revision.updatedAt)}`}
                </option>
              ))}
            </select>
          </label>

          {loading ? (
            <div className="mt-4 space-y-3 rounded-2xl border border-dashed border-base-300 p-5">
              <div className="h-4 w-40 animate-pulse rounded bg-base-300" />
              <div className="h-4 w-52 animate-pulse rounded bg-base-300" />
              <div className="h-4 w-48 animate-pulse rounded bg-base-300" />
            </div>
          ) : selectedRevision ? (
            <div className="mt-4 space-y-4 rounded-2xl border border-base-300 bg-base-200/40 p-5">
              <div className="flex items-center justify-between">
                <span
                  className={`badge ${selectedRevision.status === 'PUBLISHED'
                      ? 'badge-success'
                      : selectedRevision.status === 'DRAFT'
                        ? 'badge-warning'
                        : 'badge-neutral'
                    }`}
                >
                  {selectedRevision.status}
                </span>
                <span className="text-sm font-semibold">Revision v{selectedRevision.revision}</span>
              </div>

              <div className="space-y-3 text-sm">
                <p>
                  <span className="font-semibold">Created:</span> {formatDateTime(selectedRevision.createdAt)} ·{' '}
                  {selectedRevision.createdBy}
                </p>
                <p>
                  <span className="font-semibold">Updated:</span> {formatDateTime(selectedRevision.updatedAt)} ·{' '}
                  {selectedRevision.updatedBy}
                </p>
                <p>
                  <span className="font-semibold">Published:</span>{' '}
                  {selectedRevision.publishedAt
                    ? `${formatDateTime(selectedRevision.publishedAt)} · ${selectedRevision.publishedBy ?? '—'}`
                    : 'Non publiee'}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-[2rem] border border-dashed border-base-300 bg-base-100 px-6 py-8 text-center">
              Aucune révision pour cette famille. Crée un brouillon pour commencer.
            </div>
          )}

          <div className="rounded-2xl border border-base-300 bg-base-200/40 px-4 py-3">
            {fullActions}
            {publishedDisabledReason ? (
              <p className="mt-2 text-xs text-base-content/60">{publishedDisabledReason}</p>
            ) : null}
            {createDraftDisabledReason ? (
              <p className="mt-1 text-xs text-base-content/60">{createDraftDisabledReason}</p>
            ) : null}
            {archiveDisabledReason ? (
              <p className="mt-1 text-xs text-warning">{archiveDisabledReason}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-6">
          {displayError ? (
            <div className="alert alert-error">
              <span>{displayError}</span>
            </div>
          ) : null}

          {rulesEditor}

          <div className="rounded-2xl border border-base-300 bg-base-200/40 px-4 py-3">{fullActions}</div>
        </div>
      </div>
      <ConfirmDialog
        open={isResetScopeConfirmOpen}
        title="Confirmer le reset"
        message="Toutes les revisions de cette famille seront supprimées et le scope reviendra à l’état vide."
        confirmLabel="Réinitialiser"
        busy={busy}
        onCancel={() => setIsResetScopeConfirmOpen(false)}
        onConfirm={() => void confirmResetScope()}
      />
    </section>
  );
};
