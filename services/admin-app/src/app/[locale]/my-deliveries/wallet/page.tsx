"use client";

import React, { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { MainLayout } from "@/components/layout/main-layout";
import { ActorWalletPanel } from "@/components/wallet/actor-wallet-panel";
import { PAYMENTS_SERVICE_URL, SERVICES } from "@/config/services";
import { Transporter } from "@/models";
import { translations } from "@/utils/i18n";

type IdentityWithContext = { id: string; currentTransporterId?: string | null };

export default function MyDeliveriesWalletPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<IdentityWithContext>();

  const { result: transportersResult } = useCustom<Transporter[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/transporters/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id },
  });

  const transporters = Array.isArray(transportersResult.data)
    ? (transportersResult.data as Transporter[])
    : [];
  const hasMultipleTransporters = transporters.length > 1;
  const effectiveTransporterId =
    identity?.currentTransporterId ?? (transporters.length === 1 ? transporters[0].id : null);

  useEffect(() => {
    if (!identity?.id || transporters.length === 0) {
      return;
    }
    if (hasMultipleTransporters && !identity.currentTransporterId) {
      router.replace(`/${locale}/session`);
    }
  }, [
    hasMultipleTransporters,
    identity?.currentTransporterId,
    identity?.id,
    locale,
    router,
    transporters.length,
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

  if (transporters.length === 0) {
    return (
      <MainLayout translations={t}>
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <h1 className="card-title">Portefeuille transporteur</h1>
            <p>Vous n&apos;avez aucun transporteur associé.</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!effectiveTransporterId) {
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
        title="Portefeuille transporteur"
        subtitle="Suivez les crédits logistiques du transporteur sélectionné et déclenchez ses retraits."
        walletUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/transporters/${effectiveTransporterId}`}
        transactionsUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/transporters/${effectiveTransporterId}/transactions`}
        cashoutUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/transporters/${effectiveTransporterId}/cashouts`}
        emptyMessage="Aucun mouvement financier n'a encore été projeté pour ce transporteur."
        cashoutDescriptionPlaceholder="Retrait transporteur"
        expectedOwnerType="TRANSPORTER"
      />
    </MainLayout>
  );
}
