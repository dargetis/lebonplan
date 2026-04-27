"use client";

import Link from "next/link";
import { useCustom } from "@refinedev/core";
import { useParams, useSearchParams } from "next/navigation";
import { MainLayout } from "@/components/layout/main-layout";
import { ActorKycWorkspace } from "@/components/kyc/actor-kyc-workspace";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import type { Transporter } from "@/models";
import { translations } from "@/utils/i18n";

export default function AdminTransporterKycPage() {
  const { locale = "fr" } = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const t = translations[locale as "fr" | "en"];
  const { result, query } = useCustom<Transporter>({
    url: `${LOGISTICS_SERVICE_URL}/admin/transporters/${id}`,
    method: "get",
    queryOptions: { enabled: !!id },
  });

  const transporter = result?.data;

  return (
    <MainLayout translations={t}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Revue KYC transporteur</h1>
            <p className="text-sm text-base-content/70">
              Gérez les pièces, les validations documentaires et la décision globale du dossier.
            </p>
          </div>
          <Link href={`/${locale}/transporters`} className="btn btn-ghost">
            Retour à la liste
          </Link>
        </div>

        {!id ? (
          <div className="alert alert-warning">
            <span>Aucun transporteur ciblé.</span>
          </div>
        ) : query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <span className="loading loading-spinner loading-lg" />
          </div>
        ) : !transporter ? (
          <div className="alert alert-warning">
            <span>Transporteur introuvable.</span>
          </div>
        ) : (
          <ActorKycWorkspace
            actorId={transporter.id}
            actorName={transporter.name}
            actorLabel="Transporteur"
            actorType="transporter"
            kycStatus={transporter.kycStatus}
            mode="admin"
            refreshActor={query.refetch}
          />
        )}
      </div>
    </MainLayout>
  );
}
