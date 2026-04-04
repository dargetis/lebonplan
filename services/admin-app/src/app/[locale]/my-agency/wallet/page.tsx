"use client";

import React from "react";
import { useParams } from "next/navigation";
import { MainLayout } from "@/components/layout/main-layout";
import { ActorWalletPanel } from "@/components/wallet/actor-wallet-panel";
import { PAYMENTS_SERVICE_URL } from "@/config/services";
import { translations } from "@/utils/i18n";

export default function MyAgencyWalletPage() {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"];

  return (
    <MainLayout translations={t}>
      <ActorWalletPanel
        title="Portefeuille de mon agence"
        subtitle="Suivez l’argent disponible sur l’agence et lancez ses retraits Mobile Money."
        walletUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/agency`}
        transactionsUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/agency/transactions`}
        cashoutUrl={`${PAYMENTS_SERVICE_URL}/wallets/me/agency/cashouts`}
        emptyMessage="Aucun mouvement financier n’a encore été enregistré pour cette agence."
        cashoutDescriptionPlaceholder="Retrait agence"
      />
    </MainLayout>
  );
}
