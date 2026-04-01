'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Building2, Route } from 'lucide-react';
import { MainLayout } from '@/components/layout/main-layout';
import { PricingRevisionManager } from '@/components/pricing/pricing-revision-manager';
import { translations } from '@/utils/i18n';
import { getMyAgency } from '@/services/pricing-service';

const MyAgencyPricingV2Page = () => {
  const { locale = 'fr' } = useParams();
  const t = translations[locale as 'fr' | 'en'];
  const [agencyId, setAgencyId] = useState<string | null>(null);
  const [agencyName, setAgencyName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAgency = async () => {
      try {
        const agency = await getMyAgency();
        setAgencyId(agency.id);
        setAgencyName(agency.name);
      } catch (caughtError: any) {
        setError(
          caughtError?.response?.data?.message ??
            caughtError?.message ??
            'Impossible de charger les informations de ton agence.',
        );
      }
    };

    void loadAgency();
  }, []);

  return (
    <MainLayout translations={t}>
      <div className="space-y-6 p-6">
        <section className="rounded-[2rem] border border-base-300 bg-gradient-to-br from-base-100 via-base-100 to-base-200 p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="badge gap-2 border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-200">
                <Building2 size={14} />
                Tarifs agence
              </div>
              <div>
                <h1 className="text-3xl font-bold">Tarification agence versionnée</h1>
                <p className="mt-2 max-w-3xl text-sm text-base-content/70">
                  Définis ici les tarifs de livraison de ton agence pour chaque itinéraire.
                  Tu peux préparer un brouillon unique par agence, y ajouter plusieurs routes,
                  puis publier la version à utiliser.
                </p>
              </div>
            </div>

            {agencyName ? (
              <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 text-right">
                <p className="text-xs uppercase tracking-[0.24em] text-base-content/50">Agence</p>
                <p className="font-semibold">{agencyName}</p>
              </div>
            ) : null}
          </div>
        </section>

        {error ? (
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        ) : null}

        {agencyId ? (
          <PricingRevisionManager family="AGENCY_ROUTE_PRICING" scopeType="AGENCY" scopeId={agencyId} />
        ) : (
          <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/70">
            <Route size={28} className="mx-auto mb-3" />
            Chargement du scope agence...
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default MyAgencyPricingV2Page;
