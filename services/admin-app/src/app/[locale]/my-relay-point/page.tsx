"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { ActorDeliverySummary, RelayPoint } from "@/models";
import { SERVICES } from "@/config/services";
import { MainLayout } from "@/components/layout/main-layout";
import { useSessionContextStore } from "@/stores/session-context.store";
import { translations } from "@/utils/i18n";
import { ActorDeliveryList } from "@/components/logistics/actor-delivery-list";

export default function MyRelayPointPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<{ id: string }>();
  const currentRelayPointId = useSessionContextStore((state) => state.activeRelayPointId);
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");

  const { result: relayPointsResult } = useCustom<RelayPoint[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/relay-points/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id },
  });

  const relayPoints = Array.isArray(relayPointsResult.data) ? (relayPointsResult.data as RelayPoint[]) : [];
  const hasMultipleRelayPoints = relayPoints.length > 1;
  const effectiveRelayPointId =
    currentRelayPointId ?? (relayPoints.length === 1 ? relayPoints[0].id : null);

  const packagesUrl =
    identity?.id && effectiveRelayPointId
      ? `${SERVICES.LOGISTICS}/packages/at-relay-point/${effectiveRelayPointId}?status=${statusFilter}`
      : "";

  const { result: packagesResult, query: packagesQuery } = useCustom<ActorDeliverySummary[]>({
    url: packagesUrl,
    method: "get",
    queryOptions: {
      enabled: !!identity?.id && !!effectiveRelayPointId,
    },
  });

  const deliveries = Array.isArray(packagesResult.data)
    ? (packagesResult.data as ActorDeliverySummary[])
    : [];

  useEffect(() => {
    if (!identity?.id || relayPoints.length === 0) return;
    if (hasMultipleRelayPoints && !currentRelayPointId) {
      router.replace(`/${locale}/session`);
    }
  }, [identity?.id, relayPoints.length, hasMultipleRelayPoints, currentRelayPointId, locale, router]);

  if (!identity) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Chargement...</p>
        </div>
      </MainLayout>
    );
  }

  if (hasMultipleRelayPoints && !currentRelayPointId) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Redirection vers le choix du contexte...</p>
        </div>
      </MainLayout>
    );
  }

  if (relayPoints.length === 0) {
    return (
      <MainLayout translations={t}>
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Aucun point relais</h1>
          <p className="mt-2 text-sm text-slate-500">
            Vous n&apos;êtes responsable d&apos;aucun point relais.
          </p>
        </div>
      </MainLayout>
    );
  }

  const currentRelayPoint = relayPoints.find((item) => item.id === effectiveRelayPointId);

  return (
    <MainLayout translations={t}>
      <div className="space-y-6">
        <div className="border-b border-slate-200">
          <nav className="-mb-px flex flex-wrap gap-6">
            {[
              { key: "current", label: "À réceptionner" },
              { key: "history", label: "Historique" },
              { key: "all", label: "Tout le flux" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key as typeof statusFilter)}
                className={`py-4 px-1 border-b-2 text-sm font-medium ${
                  statusFilter === tab.key
                    ? "border-slate-900 text-slate-900"
                    : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <ActorDeliveryList
          deliveries={deliveries}
          role="relay_point"
          loading={packagesQuery.isLoading}
          title="Colis du point relais"
          subtitle={
            currentRelayPoint
              ? `${currentRelayPoint.name} · ${currentRelayPoint.address}, ${currentRelayPoint.city}. La liste met d’abord en avant les colis, puis déroule le parcours complet uniquement quand c’est utile.`
              : "Gardez sous les yeux les colis attendus, présents ou déjà remis sans fouiller dans une liste d’étapes brutes."
          }
          emptyTitle="Aucun colis à afficher"
          emptyDescription={
            statusFilter === "current"
              ? "Aucun colis n’est actuellement attendu ou présent à ce point relais."
              : statusFilter === "history"
                ? "Aucun historique n’a encore été enregistré pour ce point relais."
                : "Aucun colis n’est encore lié à ce contexte point relais."
          }
        />
      </div>
    </MainLayout>
  );
}
