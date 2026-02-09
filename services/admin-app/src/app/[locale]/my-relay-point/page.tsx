"use client";

/**
 * Mon Point Relais.
 * Utilise le point relais courant depuis le contexte (currentRelayPointId), choisi au login (session).
 * SPEC-MULTI-PROFILS-ET-FLUX-DEVENIR.md §2–3, §8.
 */

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { PackageAtRelayPoint, RelayPoint } from "@/models";
import { SERVICES } from "@/config/services";
import { MainLayout } from "@/components/layout/main-layout";
import { translations } from "@/utils/i18n";

type IdentityWithContext = { id: string; currentRelayPointId?: string | null };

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

export default function MyRelayPointPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<IdentityWithContext>();
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");

  const currentRelayPointId = identity?.currentRelayPointId ?? null;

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

  const { result: packagesResult, query: packagesQuery } = useCustom<PackageAtRelayPoint[]>({
    url: packagesUrl,
    method: "get",
    queryOptions: {
      enabled: !!identity?.id && !!effectiveRelayPointId,
    },
  });

  const packages = Array.isArray(packagesResult.data) ? (packagesResult.data as PackageAtRelayPoint[]) : [];
  const isLoading = packagesQuery.isLoading;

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
        <div className="flex flex-col space-y-6">
          <div className="card bg-base-100 shadow-xl p-8 text-center">
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun point relais</h3>
            <p className="mt-1 text-sm text-gray-500">
              Vous n&apos;êtes responsable d&apos;aucun point relais
            </p>
          </div>
        </div>
      </MainLayout>
    );
  }

  const currentRelayPoint = relayPoints.find((rp) => rp.id === effectiveRelayPointId);

  return (
    <MainLayout translations={t}>
      <div className="flex flex-col space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Mon Point Relais</h1>
          <p className="text-sm text-gray-600 mt-1">
            {currentRelayPoint
              ? `${currentRelayPoint.name} — ${currentRelayPoint.address}, ${currentRelayPoint.city}`
              : "Gérez les colis de votre point relais"}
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
                Actuellement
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
            <div className="text-gray-500">Chargement des colis...</div>
          </div>
        ) : packages.length === 0 ? (
          <div className="card bg-base-100 shadow-xl p-8 text-center">
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun colis</h3>
            <p className="mt-1 text-sm text-gray-500">
              {statusFilter === "current"
                ? "Aucun colis actuellement dans ce point relais"
                : statusFilter === "history"
                  ? "Aucun historique de colis pour ce point relais"
                  : "Aucun colis pour ce point relais"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {packages.map((pkg: PackageAtRelayPoint) => (
              <div
                key={pkg.packageId}
                className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow"
              >
                <div className="card-body">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{pkg.packageCode}</h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            STATUS_COLORS[pkg.stepStatus as keyof typeof STATUS_COLORS]
                          }`}
                        >
                          {STATUS_LABELS[pkg.stepStatus as keyof typeof STATUS_LABELS]}
                        </span>
                      </div>
                      {pkg.stepDescription && (
                        <p className="text-sm text-gray-600 mb-2">{pkg.stepDescription}</p>
                      )}
                      {pkg.packageDescription && (
                        <p className="text-sm text-gray-500 italic">{pkg.packageDescription}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">
                        {PACKAGE_STATUS_LABELS[pkg.packageStatus as keyof typeof PACKAGE_STATUS_LABELS]}
                      </div>
                      {pkg.deliveryEstimatedEnd && (
                        <div className="text-xs text-gray-500 mt-1">
                          Livraison estimée: {new Date(pkg.deliveryEstimatedEnd).toLocaleDateString("fr-FR")}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-gray-500 mb-1">Dimensions</div>
                      <div className="font-medium">{pkg.packageWeightGrams}g</div>
                      <div className="text-xs text-gray-600">
                        {pkg.packageHeightCm} x {pkg.packageWidthCm} cm
                      </div>
                    </div>

                    <div>
                      <div className="text-gray-500 mb-1">Étape actuelle</div>
                      <div className="font-medium">
                        {pkg.stepHandlerType} → {pkg.stepRecipientType}
                      </div>
                    </div>

                    <div>
                      <div className="text-gray-500 mb-1">Statut de livraison</div>
                      <div className="font-medium capitalize">{pkg.deliveryStatus}</div>
                    </div>
                  </div>

                  {pkg.stepStartedAt && (
                    <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-gray-500">
                      Arrivé le: {new Date(pkg.stepStartedAt).toLocaleString("fr-FR")}
                      {pkg.stepCompletedAt && (
                        <>
                          {" "}
                          • Parti le: {new Date(pkg.stepCompletedAt).toLocaleString("fr-FR")}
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
