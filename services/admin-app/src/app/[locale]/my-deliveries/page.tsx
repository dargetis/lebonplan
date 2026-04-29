"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { ActorDeliverySummary, Transporter } from "@/models";
import { SERVICES } from "@/config/services";
import { MainLayout } from "@/components/layout/main-layout";
import { useSessionContextStore } from "@/stores/session-context.store";
import { translations } from "@/utils/i18n";
import { ActorDeliveryList } from "@/components/logistics/actor-delivery-list";
import { ActorEmptyState, KycRequiredState } from "@/components/kyc/kyc-required-state";

export default function MyDeliveriesPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<{ id: string }>();
  const currentTransporterId = useSessionContextStore((state) => state.activeTransporterId);
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");

  const { result: transportersResult, query: transportersQuery } = useCustom<Transporter[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/transporters/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id },
  });

  const transporters = Array.isArray(transportersResult.data) ? (transportersResult.data as Transporter[]) : [];
  const hasMultipleTransporters = transporters.length > 1;
  const effectiveTransporterId = currentTransporterId ?? (transporters.length === 1 ? transporters[0].id : null);

  const deliveriesUrl =
    identity?.id && effectiveTransporterId
      ? `${SERVICES.LOGISTICS}/deliveries/my-packages?status=${statusFilter}&transporterId=${effectiveTransporterId}`
      : "";

  const { result: deliveriesResult, query: deliveriesQuery } = useCustom<ActorDeliverySummary[]>({
    url: deliveriesUrl,
    method: "get",
    queryOptions: {
      enabled: !!identity?.id && !!effectiveTransporterId,
    },
  });

  const deliveries = Array.isArray(deliveriesResult.data)
    ? (deliveriesResult.data as ActorDeliverySummary[])
    : [];

  useEffect(() => {
    if (!identity?.id || !transportersQuery.isFetched || transporters.length === 0) return;
    if (hasMultipleTransporters && !currentTransporterId) {
      router.replace(`/${locale}/session`);
    }
  }, [identity?.id, transportersQuery.isFetched, transporters.length, hasMultipleTransporters, currentTransporterId, locale, router]);

  if (!identity) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Chargement...</p>
        </div>
      </MainLayout>
    );
  }

  if (hasMultipleTransporters && !currentTransporterId) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Redirection vers le choix du contexte...</p>
        </div>
      </MainLayout>
    );
  }

  if (transportersQuery.isLoading) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Chargement...</p>
        </div>
      </MainLayout>
    );
  }

  if (transportersQuery.isFetched && transporters.length === 0) {
    return (
      <MainLayout translations={t}>
        <ActorEmptyState
          title="Aucun transporteur"
          description="Vous n’avez aucun transporteur associé à votre compte. Créez votre profil transporteur pour accéder aux livraisons."
          ctaHref={`/${locale}/become-transporter`}
          ctaLabel="Devenir transporteur"
        />
      </MainLayout>
    );
  }

  const currentTransporter = transporters.find((item) => item.id === effectiveTransporterId);
  if (currentTransporter && !["approved", "exempt"].includes(currentTransporter.kycStatus)) {
    return (
      <MainLayout translations={t}>
        <KycRequiredState
          title="KYC transporteur requis"
          description="Les livraisons seront disponibles après validation de votre dossier KYC ou activation via agence."
          kycStatus={currentTransporter.kycStatus}
          kycHref={`/${locale}/profile/transporter/kyc`}
        />
      </MainLayout>
    );
  }

  return (
    <MainLayout translations={t}>
      <div className="space-y-6">
        <div className="border-b border-slate-200">
          <nav className="-mb-px flex flex-wrap gap-6">
            {[
              { key: "current", label: "À traiter" },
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
          role="transporter"
          loading={deliveriesQuery.isLoading}
          title="Mes livraisons"
          subtitle={
            currentTransporter
              ? `Vue colis pour ${currentTransporter.name}. Chaque carte raconte une livraison complète, avec les étapes disponibles uniquement quand vous en avez besoin.`
              : "Suivez vos colis en cours, vos remises à venir et l’historique complet sans naviguer dans une liste de steps bruts."
          }
          emptyTitle="Aucune livraison à afficher"
          emptyDescription={
            statusFilter === "current"
              ? "Aucun colis ne vous attend pour le moment."
              : statusFilter === "history"
                ? "Votre historique n’a encore enregistré aucune remise."
                : "Aucun colis n’est encore rattaché à ce contexte transporteur."
          }
        />
      </div>
    </MainLayout>
  );
}
