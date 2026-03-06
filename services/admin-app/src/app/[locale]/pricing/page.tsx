'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { AlertTriangle, Layers3, RotateCcw, Sparkles } from 'lucide-react';
import { MainLayout } from '@/components/layout/main-layout';
import { PricingRevisionManager } from '@/components/pricing/pricing-revision-manager';
import { translations } from '@/utils/i18n';
import {
  GLOBAL_PRICING_FAMILIES,
  initializeDefaultPricing,
  PRICING_FAMILY_LABELS,
} from '@/services/pricing-service';
import { PricingFamily } from '@/models';

const PricingPage = () => {
  const { locale = 'fr' } = useParams();
  const t = translations[locale as 'fr' | 'en'];
  const [activeFamily, setActiveFamily] = useState<PricingFamily>('ANNOUNCEMENT_PRICING');
  const [refreshToken, setRefreshToken] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showResetWarning, setShowResetWarning] = useState(false);

  const handleInitialize = async (erase: boolean) => {
    setBusy(true);
    setError(null);
    setFeedback(null);

    try {
      const response = await initializeDefaultPricing(erase);
      setFeedback(
        erase
          ? `Reset termine: ${response.deletedVersionsCount} revisions supprimees, ${response.createdVersions.length} revisions publiees.`
          : `${response.createdVersions.length} revisions par defaut publiees.`,
      );
      setRefreshToken((current) => current + 1);
    } catch (caughtError: any) {
      setError(
        caughtError?.response?.data?.message ??
          caughtError?.message ??
          'Impossible d’initialiser les pricings par defaut.',
      );
    } finally {
      setBusy(false);
      setShowResetWarning(false);
    }
  };

  return (
    <MainLayout translations={t} contentClassName="p-0" contentWrapperClassName="mx-3">
      <div className="space-y-4 p-0">
        <section className="rounded-[2rem] border border-base-300 bg-gradient-to-br from-base-100 via-base-100 to-base-200 p-6 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="badge badge-primary badge-outline gap-2">
                <Layers3 size={14} />
                Pricing global
              </div>
              <div>
                <h1 className="text-3xl font-bold">Configuration des prix</h1>
                <p className="mt-2 max-w-3xl text-sm text-base-content/70">
                  Definis ici les regles tarifaires qui s’appliquent aux annonces, aux transporteurs,
                  aux points relais, aux frais de paiement et aux payouts. Tu peux preparer un brouillon,
                  puis publier quand tout est valide.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => void handleInitialize(false)}>
                <Sparkles size={16} />
                Init default pricing
              </button>
              <button
                className="btn btn-error btn-sm text-white"
                disabled={busy}
                onClick={() => setShowResetWarning(true)}
              >
                <RotateCcw size={16} />
                Reset pricing
              </button>
            </div>
          </div>

          {showResetWarning ? (
            <div className="mt-5 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning-content">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  <p>
                    Le reset supprime l’historique des revisions, puis republie les prix par defaut.
                    Cette action est irreversible.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setShowResetWarning(false)}>
                    Annuler
                  </button>
                  <button className="btn btn-error btn-sm text-white" disabled={busy} onClick={() => void handleInitialize(true)}>
                    Confirmer le reset
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {feedback ? (
            <div className="alert alert-success mt-4">
              <span>{feedback}</span>
            </div>
          ) : null}

          {error ? (
            <div className="alert alert-error mt-4">
              <span>{error}</span>
            </div>
          ) : null}
        </section>

        <div role="tablist" className="tabs tabs-border">
          {GLOBAL_PRICING_FAMILIES.map((family) => (
            <button
              role="tab"
              key={family}
              className={`tab ${activeFamily === family ? 'tab-active' : ''}`}
              onClick={() => setActiveFamily(family)}
            >
              {PRICING_FAMILY_LABELS[family]}
            </button>
          ))}
        </div>

        <PricingRevisionManager
          family={activeFamily}
          scopeType="GLOBAL"
          refreshToken={refreshToken}
        />
      </div>
    </MainLayout>
  );
};

export default PricingPage;
