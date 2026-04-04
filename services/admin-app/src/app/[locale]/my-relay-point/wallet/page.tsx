"use client";

import React, { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { MainLayout } from "@/components/layout/main-layout";
import { ActorWalletPanel } from "@/components/wallet/actor-wallet-panel";
import { PAYMENTS_SERVICE_URL, SERVICES } from "@/config/services";
import { RelayPoint } from "@/models";
import { useSessionContextStore } from "@/stores/session-context.store";
import { translations } from "@/utils/i18n";

export default function MyRelayPointWalletPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<{ id: string }>();
  const currentRelayPointId = useSessionContextStore((state) => state.activeRelayPointId);

  const { result: relayPointsResult } = useCustom<RelayPoint[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/relay-points/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id },
  });

  const relayPoints = Array.isArray(relayPointsResult.data)
    ? (relayPointsResult.data as RelayPoint[])
    : [];
  const hasMultipleRelayPoints = relayPoints.length > 1;
  const effectiveRelayPointId = currentRelayPointId ?? (relayPoints.length === 1 ? relayPoints[0].id : null);

  useEffect(() => {
    if (!identity?.id || relayPoints.length === 0) {
      return;
    }
    if (hasMultipleRelayPoints && !currentRelayPointId) {
      router.replace(`/${locale}/session`);
    }
  }, [
    hasMultipleRelayPoints,
    identity?.id,
    currentRelayPointId,
    locale,
    relayPoints.length,
    router,
  ]);

  if (!identity) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Chargement...</p>
        </div>
      </MainLayout>
    );
  }

  if (relayPoints.length === 0) {
    return (
      <MainLayout translations={t}>
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <h1 className="card-title">Portefeuille point relais</h1>
            <p>Vous n&apos;êtes responsable d&apos;aucun point relais.</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!effectiveRelayPointId) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Redirection vers le choix du contexte...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout translations={t}>
      <ActorWalletPanel
        title="Portefeuille du point relais"
        subtitle="Consultez l’argent disponible pour ce point relais et lancez ses retraits."
        walletUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/relay-points/${effectiveRelayPointId}`}
        transactionsUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/relay-points/${effectiveRelayPointId}/transactions`}
        cashoutUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/relay-points/${effectiveRelayPointId}/cashouts`}
        emptyMessage="Aucun mouvement financier n’a encore été enregistré pour ce point relais."
        cashoutDescriptionPlaceholder="Retrait point relais"
        expectedOwnerType="RELAY_POINT"
      />
    </MainLayout>
  );
}
