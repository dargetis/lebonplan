"use client";

import Link from "next/link";
import { useCustom } from "@refinedev/core";
import { useParams, useSearchParams } from "next/navigation";
import { MainLayout } from "@/components/layout/main-layout";
import { ActorKycWorkspace } from "@/components/kyc/actor-kyc-workspace";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import type { Agency } from "@/models";
import { translations } from "@/utils/i18n";

export default function AdminAgencyKycPage() {
  const { locale = "fr" } = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const t = translations[locale as "fr" | "en"];
  const { result, query } = useCustom<Agency>({
    url: `${LOGISTICS_SERVICE_URL}/admin/agencies/${id}`,
    method: "get",
    queryOptions: { enabled: !!id },
  });

  const agency = result?.data;

  return (
    <MainLayout translations={t}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Revue agence</h1>
            <p className="text-sm text-base-content/70">
              Téléchargez le contrat, vérifiez la version signée et basculez ensuite l’agence à l’état exempt.
            </p>
          </div>
          <Link href={`/${locale}/agencies`} className="btn btn-ghost">
            Retour à la liste
          </Link>
        </div>

        {!id ? (
          <div className="alert alert-warning">
            <span>Aucune agence ciblée.</span>
          </div>
        ) : query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <span className="loading loading-spinner loading-lg" />
          </div>
        ) : !agency ? (
          <div className="alert alert-warning">
            <span>Agence introuvable.</span>
          </div>
        ) : (
          <ActorKycWorkspace
            actorId={agency.id}
            actorName={agency.name}
            actorLabel="Agence"
            actorType="agency"
            kycStatus={agency.kycStatus}
            mode="admin"
            refreshActor={query.refetch}
          />
        )}
      </div>
    </MainLayout>
  );
}
