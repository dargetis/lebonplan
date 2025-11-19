"use client";

import React, { useState } from "react";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { MyDeliveryStep, Transporter } from "@/models";
import { SERVICES } from "@/config/services";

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
  const { data: identity } = useGetIdentity<{ id: string }>();
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");

  // Get user's transporters using useCustom
  const { result: transportersResult } = useCustom<Transporter[]>({
    url: `${SERVICES.LOGISTICS}/transporters/by-representant/${identity?.id}`,
    method: "get",
    queryOptions: {
      enabled: !!identity?.id,
    },
  });

  // Get delivery steps using useCustom
  const { result: stepsResult, query: stepsQuery } = useCustom<MyDeliveryStep[]>({
    url: `${SERVICES.LOGISTICS}/deliveries/my-steps`,
    method: "get",
    config: {
      query: {
        status: statusFilter,
      },
    },
    queryOptions: {
      enabled: !!identity?.id,
    },
  });

  const transporters = (transportersResult.data as Transporter[]) || [];
  const steps = (stepsResult.data as MyDeliveryStep[]) || [];
  const isLoading = stepsQuery.isLoading;

  if (!identity) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-500">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Mes Livraisons</h1>
        <p className="text-gray-600">
          Gérez vos livraisons en tant que transporteur
        </p>
      </div>

      {/* Transporters Summary */}
      {transporters.length > 0 && (
        <div className="mb-6 bg-white rounded-lg shadow p-4">
          <h2 className="text-lg font-semibold mb-3">Mes Véhicules</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {transporters.map((transporter: Transporter) => (
              <div
                key={transporter.id}
                className="border rounded-lg p-3 bg-gray-50"
              >
                <div className="font-medium">{transporter.name}</div>
                <div className="text-sm text-gray-600">Type: {transporter.type}</div>
                <div className="text-sm">
                  <span
                    className={`inline-block px-2 py-1 rounded-full text-xs ${transporter.status === "LIBRE"
                      ? "bg-green-100 text-green-800"
                      : "bg-orange-100 text-orange-800"
                      }`}
                  >
                    {transporter.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setStatusFilter("current")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${statusFilter === "current"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
            >
              En cours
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

      {/* Deliveries List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Chargement des livraisons...</div>
        </div>
      ) : steps.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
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
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            Aucune livraison
          </h3>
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
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {step.packageCode}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[step.stepStatus as keyof typeof STATUS_COLORS]
                        }`}
                    >
                      {STATUS_LABELS[step.stepStatus as keyof typeof STATUS_LABELS]}
                    </span>
                  </div>
                  {step.stepDescription && (
                    <p className="text-sm text-gray-600 mb-2">
                      {step.stepDescription}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">
                    {PACKAGE_STATUS_LABELS[step.packageStatus as keyof typeof PACKAGE_STATUS_LABELS]}
                  </div>
                  {step.deliveryEstimatedEnd && (
                    <div className="text-xs text-gray-500 mt-1">
                      Livraison estimée:{" "}
                      {new Date(step.deliveryEstimatedEnd).toLocaleDateString("fr-FR")}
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
                    <div className="text-xs text-gray-600">
                      {step.relayPointCity}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-gray-500 mb-1">Rôle</div>
                  <div className="font-medium">
                    {step.stepHandlerType === "TRANSPORTER"
                      ? "Handler"
                      : "Recipient"}
                  </div>
                </div>
              </div>

              {step.stepStartedAt && (
                <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-gray-500">
                  Démarré le:{" "}
                  {new Date(step.stepStartedAt).toLocaleString("fr-FR")}
                  {step.stepCompletedAt && (
                    <>
                      {" "}
                      • Terminé le:{" "}
                      {new Date(step.stepCompletedAt).toLocaleString("fr-FR")}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
