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

export default function MyDeliveriesPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<{ id: string }>();
  const currentTransporterId = useSessionContextStore((state) => state.activeTransporterId);
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");

  const { result: transportersResult } = useCustom<Transporter[]>({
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
    if (!identity?.id || transporters.length === 0) return;
    if (hasMultipleTransporters && !currentTransporterId) {
      router.replace(`/${locale}/session`);
    }
  }, [identity?.id, transporters.length, hasMultipleTransporters, currentTransporterId, locale, router]);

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

  if (transporters.length === 0) {
    return (
      <MainLayout translations={t}>
        <div className="max-w-xl mx-auto py-8 px-4">
          <h1 className="text-2xl font-bold mb-2">Mes Livraisons</h1>
          <p className="text-base-content/70">
            Vous n&apos;avez aucun véhicule associé. Contactez votre agence ou l&apos;administrateur.
          </p>
        </div>
      </MainLayout>
    );
  }

  const currentTransporter = transporters.find((item) => item.id === effectiveTransporterId);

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
