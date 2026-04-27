"use client";

import Link from "next/link";
import { useCustom } from "@refinedev/core";
import { useParams, useSearchParams } from "next/navigation";
import { MainLayout } from "@/components/layout/main-layout";
import { ActorKycWorkspace } from "@/components/kyc/actor-kyc-workspace";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import type { RelayPoint } from "@/models";
import { translations } from "@/utils/i18n";

export default function AdminRelayPointKycPage() {
  const { locale = "fr" } = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const t = translations[locale as "fr" | "en"];
  const { result, query } = useCustom<RelayPoint>({
    url: `${LOGISTICS_SERVICE_URL}/admin/relay-points/${id}`,
    method: "get",
    queryOptions: { enabled: !!id },
  });

  const relayPoint = result?.data;

  return (
    <MainLayout translations={t}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Revue KYC point relais</h1>
            <p className="text-sm text-base-content/70">
              Ouvrez les pièces, tranchez les statuts documentaires et validez ou rejetez le dossier global.
            </p>
          </div>
          <Link href={`/${locale}/relay-points`} className="btn btn-ghost">
            Retour à la liste
          </Link>
        </div>

        {!id ? (
          <div className="alert alert-warning">
            <span>Aucun point relais ciblé.</span>
          </div>
        ) : query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <span className="loading loading-spinner loading-lg" />
          </div>
        ) : !relayPoint ? (
          <div className="alert alert-warning">
            <span>Point relais introuvable.</span>
          </div>
        ) : (
          <ActorKycWorkspace
            actorId={relayPoint.id}
            actorName={relayPoint.name}
            actorLabel="Point relais"
            actorType="relay-point"
            kycStatus={relayPoint.kycStatus}
            mode="admin"
            refreshActor={query.refetch}
          />
        )}
      </div>
    </MainLayout>
  );
}
