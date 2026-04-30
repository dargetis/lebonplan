"use client";

/**
 * Mes Livraisons (transporteur).
 * Utilise le transporteur courant depuis le contexte (currentTransporterId), choisi au login (session).
 * SPEC-MULTI-PROFILS-ET-FLUX-DEVENIR.md §2–3, §8.
 */

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { MyDeliveryStep, Transporter } from "@/models";
import { SERVICES } from "@/config/services";
import { MainLayout } from "@/components/layout/main-layout";
import { translations } from "@/utils/i18n";

type IdentityWithContext = { id: string; currentTransporterId?: string | null };

const STATUS_LABELS = {
  pending: "En attente",
  active: "En cours",
  completed: "Terminé",
  failed: "Échoué",
  skipped: "Ignoré",
};

const STATUS_COLORS = {
  pending: "bg-gray-100 text-gray-800",
  active: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  skipped: "bg-yellow-100 text-yellow-800",
};

const PACKAGE_STATUS_LABELS = {
  CREATED: "Créé",
  DEPOSITED: "Déposé",
  IN_TRANSIT: "En transit",
  DELIVERED: "Livré",
  RETURNED: "Retourné",
};

export default function MyDeliveriesPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<IdentityWithContext>();
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");

  const currentTransporterId = identity?.currentTransporterId ?? null;

  const { result: transportersResult } = useCustom<Transporter[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/transporters/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id },
  });

  const transporters = Array.isArray(transportersResult.data) ? (transportersResult.data as Transporter[]) : [];
  const hasMultipleTransporters = transporters.length > 1;
  const effectiveTransporterId = currentTransporterId ?? (transporters.length === 1 ? transporters[0].id : null);

  const stepsUrl =
    identity?.id && effectiveTransporterId
      ? `${SERVICES.LOGISTICS}/deliveries/my-steps?status=${statusFilter}&transporterId=${effectiveTransporterId}`
      : "";

  const { result: stepsResult, query: stepsQuery } = useCustom<MyDeliveryStep[]>({
    url: stepsUrl,
    method: "get",
    queryOptions: {
      enabled: !!identity?.id && !!effectiveTransporterId,
    },
  });

  const steps = Array.isArray(stepsResult.data) ? (stepsResult.data as MyDeliveryStep[]) : [];
  const isLoading = stepsQuery.isLoading;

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

  const currentTransporter = transporters.find((tr) => tr.id === effectiveTransporterId);

  return (
    <MainLayout translations={t}>
      <div className="flex flex-col space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Mes Livraisons</h1>
          <p className="text-sm text-gray-600 mt-1">
            {currentTransporter
              ? `Transporteur : ${currentTransporter.name}`
              : "Gérez vos livraisons en tant que transporteur"}
          </p>
        </div>

        <div>
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setStatusFilter("current")}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  statusFilter === "current"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                En cours
              </button>
              <button
                onClick={() => setStatusFilter("history")}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  statusFilter === "history"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                Historique
              </button>
              <button
                onClick={() => setStatusFilter("all")}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  statusFilter === "all"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                Tout
              </button>
            </nav>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Chargement des livraisons...</div>
          </div>
        ) : steps.length === 0 ? (
          <div className="card bg-base-100 shadow-xl p-8 text-center">
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune livraison</h3>
            <p className="mt-1 text-sm text-gray-500">
              {statusFilter === "current"
                ? "Vous n'avez pas de livraisons en cours"
                : statusFilter === "history"
                  ? "Vous n'avez pas d'historique de livraisons"
                  : "Vous n'avez aucune livraison"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {steps.map((step: MyDeliveryStep) => (
              <div
                key={step.stepId}
                className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow"
              >
                <div className="card-body">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{step.packageCode}</h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            STATUS_COLORS[step.stepStatus as keyof typeof STATUS_COLORS]
                          }`}
                        >
                          {STATUS_LABELS[step.stepStatus as keyof typeof STATUS_LABELS]}
                        </span>
                      </div>
                      {step.stepDescription && (
                        <p className="text-sm text-gray-600 mb-2">{step.stepDescription}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">
                        {PACKAGE_STATUS_LABELS[step.packageStatus as keyof typeof PACKAGE_STATUS_LABELS]}
                      </div>
                      {step.deliveryEstimatedEnd && (
                        <div className="text-xs text-gray-500 mt-1">
                          Livraison estimée: {new Date(step.deliveryEstimatedEnd).toLocaleDateString("fr-FR")}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-gray-500 mb-1">Colis</div>
                      <div className="font-medium">
                        {step.packageWeightGrams}g - {step.packageHeightCm}x
                        {step.packageWidthCm}cm
                      </div>
                    </div>

                    {step.relayPointName && (
                      <div>
                        <div className="text-gray-500 mb-1">Point relais</div>
                        <div className="font-medium">{step.relayPointName}</div>
                        <div className="text-xs text-gray-600">{step.relayPointCity}</div>
                      </div>
                    )}

                    <div>
                      <div className="text-gray-500 mb-1">Rôle</div>
                      <div className="font-medium">
                        {step.stepHandlerType === "TRANSPORTER" ? "Handler" : "Recipient"}
                      </div>
                    </div>
                  </div>

                  {step.stepStartedAt && (
                    <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-gray-500">
                      Démarré le: {new Date(step.stepStartedAt).toLocaleString("fr-FR")}
                      {step.stepCompletedAt && (
                        <>
                          {" "}
                          • Terminé le: {new Date(step.stepCompletedAt).toLocaleString("fr-FR")}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
