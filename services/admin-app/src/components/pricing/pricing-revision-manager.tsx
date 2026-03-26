'use client';

import React, { useEffect, useMemo, useState } from 'react';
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
import { normalizeSymmetricRouteKey } from '@lebonplan/shared-pricing';
import {
  archivePricingRevision,
  createPricingRevision,
  EMPTY_PRICING_RULES,
  getAnnouncementCategories,
  getPricingRevision,
  getPricingRevisionPicker,
  PRICING_FAMILY_LABELS,
  publishPricingRevision,
  updatePricingRevision,
} from '@/services/pricing-service';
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

const cloneRules = <TFamily extends PricingFamily>(
  rules: PricingRulesByFamily[TFamily],
): PricingRulesByFamily[TFamily] => JSON.parse(JSON.stringify(rules));

const formatDateTime = (value: string | null) => {
  if (!value) {
    return 'Non publiee';
  }

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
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
    'Tu regles les tarifs agence par itineraire et type de colis, avec surcharge par categorie.',
  PAYOUT_PROVIDER_PRICING:
    'Tu regles les frais de retrait (payout) et le montant minimum de retrait par provider (MOMO/OM).',
};

const normalizeRulesForSave = (
  family: PricingFamily,
  inputRules: PricingRulesByFamily[PricingFamily],
): PricingRulesByFamily[PricingFamily] => {
  const rules = cloneRules(inputRules);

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
        routeKey: typedRules.routeKey ? normalizeSymmetricRouteKey(typedRules.routeKey) : typedRules.routeKey,
        packageTypes: typedRules.packageTypes.map((packageType) => ({
          ...packageType,
          tiers: normalizeTierRows(packageType.tiers),
        })),
      };
    }
    default:
      return rules;
  }
};

export const PricingRevisionManager: React.FC<PricingRevisionManagerProps> = ({
  family,
  scopeType,
  scopeId,
  refreshToken = 0,
}) => {
  const [picker, setPicker] = useState<PricingRevisionPicker | null>(null);
  const [selectedRevisionId, setSelectedRevisionId] = useState<string>('');
  const [selectedRevision, setSelectedRevision] = useState<PricingRevisionDetail | null>(null);
  const [rules, setRules] = useState<PricingRulesByFamily[PricingFamily]>(cloneRules(EMPTY_PRICING_RULES[family]));
  const [categories, setCategories] = useState<Category[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPicker = async (preferredRevisionId?: string) => {
    setLoading(true);
    setError(null);

    try {
      const revisionPicker = await getPricingRevisionPicker({ family, scopeType, scopeId });
      setPicker(revisionPicker);

      const nextRevisionId =
        preferredRevisionId ??
        revisionPicker.publishedRevisionId ??
        revisionPicker.revisions[0]?.id ??
        '';

      setSelectedRevisionId(nextRevisionId);

      if (!nextRevisionId) {
        setSelectedRevision(null);
        setRules(cloneRules(EMPTY_PRICING_RULES[family]));
        return;
      }

      const revision = await getPricingRevision(nextRevisionId);
      setSelectedRevision(revision);
      setRules(cloneRules(revision.rules));
    } catch (caughtError: any) {
      setError(
        caughtError?.response?.data?.message ??
          caughtError?.message ??
          'Impossible de charger les revisions pricing.',
      );
      setPicker({ publishedRevisionId: null, revisions: [] });
      setSelectedRevision(null);
      setRules(cloneRules(EMPTY_PRICING_RULES[family]));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPicker();
  }, [family, scopeType, scopeId, refreshToken]);

  useEffect(() => {
    setRules(cloneRules(EMPTY_PRICING_RULES[family]));
    setValidationErrors([]);
  }, [family]);

  useEffect(() => {
    void getAnnouncementCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const loadRevision = async (revisionId: string) => {
    setBusy(true);
    setError(null);

    try {
      const revision = await getPricingRevision(revisionId);
      setSelectedRevision(revision);
      setSelectedRevisionId(revisionId);
      setRules(cloneRules(revision.rules));
    } catch (caughtError: any) {
      setError(
        caughtError?.response?.data?.message ??
          caughtError?.message ??
          'Impossible de charger cette revision.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async () => {
    setBusy(true);
    setError(null);

    try {
      const normalizedRules = normalizeRulesForSave(family, rules);
      const created = await createPricingRevision({
        family,
        scopeType,
        scopeId,
        rules: normalizedRules,
      });

      await loadPicker(created.id);
    } catch (caughtError: any) {
      setError(
        caughtError?.response?.data?.message ??
          caughtError?.message ??
          'Impossible de creer le brouillon.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedRevision || validationErrors.length > 0) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const normalizedRules = normalizeRulesForSave(family, rules);
      const updated = await updatePricingRevision(selectedRevision.id, normalizedRules);
      setSelectedRevision(updated);
      setRules(cloneRules(updated.rules));
      await loadPicker(updated.id);
    } catch (caughtError: any) {
      setError(
        caughtError?.response?.data?.message ??
          caughtError?.message ??
          'Impossible d’enregistrer cette revision.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedRevision) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const published = await publishPricingRevision(selectedRevision.id);
      await loadPicker(published.id);
    } catch (caughtError: any) {
      setError(
        caughtError?.response?.data?.message ??
          caughtError?.message ??
          'Impossible de publier cette revision.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async () => {
    if (!selectedRevision || selectedRevision.status === 'PUBLISHED') {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const archived = await archivePricingRevision(selectedRevision.id);
      await loadPicker(archived.id);
    } catch (caughtError: any) {
      setError(
        caughtError?.response?.data?.message ??
          caughtError?.message ??
          'Impossible d’archiver cette revision.',
      );
    } finally {
      setBusy(false);
    }
  };

  const selectedStatus = selectedRevision?.status ?? null;
  const saveDisabled = busy || selectedStatus !== 'DRAFT' || validationErrors.length > 0;
  const publishedDisabledReason =
    selectedStatus === 'PUBLISHED'
      ? 'Cette revision est deja la version publiee.'
      : null;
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
            onChange={(next) => setRules(next)}
            {...commonProps}
          />
        );
      case 'PAYMENT_PROVIDER_PRICING':
        return (
          <PaymentProviderPricingEditor
            rules={rules as PricingRulesByFamily['PAYMENT_PROVIDER_PRICING']}
            onChange={(next) => setRules(next)}
            canEdit={selectedStatus === 'DRAFT'}
          />
        );
      case 'TRANSPORTER_PRICING':
        return (
          <TransporterPricingEditor
            rules={rules as PricingRulesByFamily['TRANSPORTER_PRICING']}
            categories={categories}
            onChange={(next) => setRules(next)}
            {...commonProps}
          />
        );
      case 'RELAY_POINT_PRICING':
        return (
          <RelayPointPricingEditor
            rules={rules as PricingRulesByFamily['RELAY_POINT_PRICING']}
            categories={categories}
            onChange={(next) => setRules(next)}
            {...commonProps}
          />
        );
      case 'AGENCY_ROUTE_PRICING':
        return (
          <AgencyRoutePricingEditor
            rules={rules as PricingRulesByFamily['AGENCY_ROUTE_PRICING']}
            categories={categories}
            onChange={(next) => setRules(next)}
            {...commonProps}
          />
        );
      case 'PAYOUT_PROVIDER_PRICING':
        return (
          <PayoutProviderPricingEditor
            rules={rules as PricingRulesByFamily['PAYOUT_PROVIDER_PRICING']}
            onChange={(next) => setRules(next)}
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
        onClick={() => void handleDuplicate()}
        disabled={busy}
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

  return (
    <section className="rounded-3xl border border-base-300 bg-base-100 shadow-sm">
      <div className="flex flex-col gap-5 border-b border-base-300 px-6 py-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="badge badge-outline badge-primary">{scopeType}</div>
          <h2 className="text-2xl font-semibold">{PRICING_FAMILY_LABELS[family]}</h2>
          <p className="max-w-2xl text-sm text-base-content/70">
            {FAMILY_EDITOR_DESCRIPTION[family]}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button className="btn btn-outline btn-sm" onClick={() => void loadPicker(selectedRevisionId)} disabled={busy}>
            <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
            Rafraichir
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => void handleDuplicate()} disabled={busy}>
            <GitBranchPlus size={16} />
            Nouveau brouillon
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 px-6 py-6">
        <div className="space-y-4">
          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-semibold">Revision</span>
            </div>
            <select
              className="select select-bordered w-full"
              disabled={loading || busy || (picker?.revisions.length ?? 0) === 0}
              value={selectedRevisionId}
              onChange={(event) => void loadRevision(event.target.value)}
            >
              {(picker?.revisions ?? []).map((revision) => (
                <option key={revision.id} value={revision.id}>
                  {`${revision.status} v${revision.revision} · modifiee le ${formatDateTime(
                    revision.updatedAt,
                  )}`}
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
                <span className={`badge ${
                  selectedRevision.status === 'PUBLISHED'
                    ? 'badge-success'
                    : selectedRevision.status === 'DRAFT'
                      ? 'badge-warning'
                      : 'badge-neutral'
                }`}>
                  {selectedRevision.status}
                </span>
                <span className="text-sm font-semibold">Revision v{selectedRevision.revision}</span>
              </div>

              <div className="space-y-3 text-sm">
                <p>
                  <span className="font-semibold">Created:</span>{' '}
                  {formatDateTime(selectedRevision.createdAt)} · {selectedRevision.createdBy}
                </p>
                <p>
                  <span className="font-semibold">Updated:</span>{' '}
                  {formatDateTime(selectedRevision.updatedAt)} · {selectedRevision.updatedBy}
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
            <div className="mt-4 rounded-2xl border border-dashed border-base-300 p-5 text-sm text-base-content/70">
              Aucune revision pour cette famille. Cree un brouillon ou initialise les pricings par defaut.
            </div>
          )}

          <div className="rounded-2xl border border-base-300 bg-base-200/40 px-4 py-3">
            {fullActions}
            {publishedDisabledReason ? (
              <p className="mt-2 text-xs text-base-content/60">{publishedDisabledReason}</p>
            ) : null}
            {archiveDisabledReason ? (
              <p className="mt-1 text-xs text-warning">{archiveDisabledReason}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-6">
          {error ? (
            <div className="alert alert-error">
              <span>{error}</span>
            </div>
          ) : null}

          {rulesEditor}

          <div className="rounded-2xl border border-base-300 bg-base-200/40 px-4 py-3">
            {fullActions}
          </div>
        </div>
      </div>
    </section>
  );
};

