"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { PackageAtRelayPoint, RelayPoint } from "@/models";
import { SERVICES } from "@/config/services";
import { MainLayout } from "@/components/layout/main-layout";
import { translations } from "@/utils/i18n";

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
  const { locale = 'fr' } = useParams();
  const t = translations[locale as 'fr' | 'en'];
  const { data: identity } = useGetIdentity<{ id: string }>();
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");
  const [selectedRelayPointId, setSelectedRelayPointId] = useState<string | null>(null);

  // Get user's relay points using useCustom
  const { result: relayPointsResult } = useCustom<RelayPoint[]>({
    url: `${SERVICES.LOGISTICS}/relay-points/by-representant/${identity?.id}`,
    method: "get",
    queryOptions: {
      enabled: !!identity?.id,
    },
  });

  const relayPoints = Array.isArray(relayPointsResult.data) ? (relayPointsResult.data as RelayPoint[]) : [];

  // Auto-select first relay point if not selected
  React.useEffect(() => {
    if (!selectedRelayPointId && relayPoints.length > 0) {
      setSelectedRelayPointId(relayPoints[0].id);
    }
  }, [relayPoints, selectedRelayPointId]);

  // Get packages at selected relay point using useCustom
  const { result: packagesResult, query: packagesQuery } = useCustom<PackageAtRelayPoint[]>({
    url: `${SERVICES.LOGISTICS}/packages/at-relay-point/${selectedRelayPointId}`,
    method: "get",
    config: {
      query: {
        status: statusFilter,
      },
    },
    queryOptions: {
      enabled: !!selectedRelayPointId,
    },
  });

  const packages = (packagesResult.data as PackageAtRelayPoint[]) || [];
  const isLoading = packagesQuery.isLoading;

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
        <div className="flex flex-col space-y-6">
          <div className="card bg-base-100 shadow-xl p-8 text-center">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            Aucun point relais
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Vous n'êtes responsable d'aucun point relais
          </p>
          </div>
        </div>
      </MainLayout>
    );
  }

  const selectedRelayPoint = relayPoints.find((rp: RelayPoint) => rp.id === selectedRelayPointId);

  return (
    <MainLayout translations={t}>
      <div className="flex flex-col space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mon Point Relais</h1>
        <p className="text-sm text-gray-600 mt-1">
          Gérez les colis de votre point relais
        </p>
      </div>

      {/* Relay Point Selector */}
      {relayPoints.length > 1 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sélectionner un point relais
          </label>
          <select
            value={selectedRelayPointId || ""}
            onChange={(e) => setSelectedRelayPointId(e.target.value)}
            className="select select-bordered w-full md:w-96"
          >
            {relayPoints.map((rp: RelayPoint) => (
              <option key={rp.id} value={rp.id}>
                {rp.name} - {rp.city}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Relay Point Info */}
      {selectedRelayPoint && (
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-semibold mb-2">{selectedRelayPoint.name}</h2>
              <p className="text-gray-600 mb-1">{selectedRelayPoint.address}</p>
              <p className="text-gray-600">{selectedRelayPoint.city}</p>
              {selectedRelayPoint.contactPhone && (
                <p className="text-sm text-gray-500 mt-2">
                  📞 {selectedRelayPoint.contactPhone}
                </p>
              )}
            </div>
            <div className="text-right">
              <span
                className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${selectedRelayPoint.status === "active"
                  ? "bg-green-100 text-green-800"
                  : selectedRelayPoint.status === "maintenance"
                    ? "bg-orange-100 text-orange-800"
                    : "bg-red-100 text-red-800"
                  }`}
              >
                {selectedRelayPoint.status === "active"
                  ? "Actif"
                  : selectedRelayPoint.status === "maintenance"
                    ? "Maintenance"
                    : "Plein"}
              </span>
              <div className="text-xs text-gray-500 mt-2">
                Capacité: {selectedRelayPoint.capacityWeightGrams / 1000}kg
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div>
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setStatusFilter("current")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${statusFilter === "current"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
            >
              Actuellement
            </button>
            <button
              onClick={() => setStatusFilter("history")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${statusFilter === "history"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
            >
              Historique
            </button>
            <button
              onClick={() => setStatusFilter("all")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${statusFilter === "all"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
            >
              Tout
            </button>
          </nav>
        </div>
      </div>

      {/* Packages List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Chargement des colis...</div>
        </div>
      ) : packages.length === 0 ? (
        <div className="card bg-base-100 shadow-xl p-8 text-center">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            Aucun colis
          </h3>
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
                    <h3 className="text-lg font-semibold text-gray-900">
                      {pkg.packageCode}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[pkg.stepStatus as keyof typeof STATUS_COLORS]
                        }`}
                    >
                      {STATUS_LABELS[pkg.stepStatus as keyof typeof STATUS_LABELS]}
                    </span>
                  </div>
                  {pkg.stepDescription && (
                    <p className="text-sm text-gray-600 mb-2">
                      {pkg.stepDescription}
                    </p>
                  )}
                  {pkg.packageDescription && (
                    <p className="text-sm text-gray-500 italic">
                      {pkg.packageDescription}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">
                    {PACKAGE_STATUS_LABELS[pkg.packageStatus as keyof typeof PACKAGE_STATUS_LABELS]}
                  </div>
                  {pkg.deliveryEstimatedEnd && (
                    <div className="text-xs text-gray-500 mt-1">
                      Livraison estimée:{" "}
                      {new Date(pkg.deliveryEstimatedEnd).toLocaleDateString("fr-FR")}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-gray-500 mb-1">Dimensions</div>
                  <div className="font-medium">
                    {pkg.packageWeightGrams}g
                  </div>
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
                  <div className="font-medium capitalize">
                    {pkg.deliveryStatus}
                  </div>
                </div>
              </div>

              {pkg.stepStartedAt && (
                <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-gray-500">
                  Arrivé le:{" "}
                  {new Date(pkg.stepStartedAt).toLocaleString("fr-FR")}
                  {pkg.stepCompletedAt && (
                    <>
                      {" "}
                      • Parti le:{" "}
                      {new Date(pkg.stepCompletedAt).toLocaleString("fr-FR")}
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
