"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useCustom, useCustomMutation } from "@refinedev/core";
import { ActorDeliverySummary, Agency, Transporter, TransportTaskSummary } from "@/models";
import { SERVICES } from "@/config/services";
import { MainLayout } from "@/components/layout/main-layout";
import { translations } from "@/utils/i18n";
import { ActorDeliveryList } from "@/components/logistics/actor-delivery-list";
import { TransportTaskList } from "@/components/logistics/transport-task-list";

export default function MyAgencyDeliveriesPage() {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"];
  const [statusFilter, setStatusFilter] = useState<"current" | "history" | "all">("current");
  const [reassigningStepId, setReassigningStepId] = useState<string | null>(null);
  const [assigningStepId, setAssigningStepId] = useState<string | null>(null);

  const { result: agencyResult } = useCustom<Agency>({
    url: `${SERVICES.LOGISTICS}/agencies/me`,
    method: "get",
  });

  const agency = agencyResult.data as Agency | undefined;

  const deliveriesUrl = agency?.id
    ? `${SERVICES.LOGISTICS}/agencies/${agency.id}/deliveries?status=${statusFilter}`
    : "";

  const { result: deliveriesResult, query: deliveriesQuery } = useCustom<ActorDeliverySummary[]>({
    url: deliveriesUrl,
    method: "get",
    queryOptions: {
      enabled: !!agency?.id,
    },
  });

  const { result: transportersResult } = useCustom<Transporter[]>({
    url: agency?.id ? `${SERVICES.LOGISTICS}/agencies/${agency.id}/transporters` : "",
    method: "get",
    queryOptions: {
      enabled: !!agency?.id,
    },
  });

  const { result: transportTasksResult, query: transportTasksQuery } = useCustom<TransportTaskSummary[]>({
    url: agency?.id ? `${SERVICES.LOGISTICS}/agencies/${agency.id}/transport-tasks` : "",
    method: "get",
    queryOptions: {
      enabled: !!agency?.id,
    },
  });

  const { mutate: customMutation } = useCustomMutation();

  const deliveries = Array.isArray(deliveriesResult.data)
    ? (deliveriesResult.data as ActorDeliverySummary[])
    : [];

  const transporters = Array.isArray(transportersResult.data)
    ? (transportersResult.data as Transporter[])
    : [];

  const transportTasks = Array.isArray(transportTasksResult.data)
    ? (transportTasksResult.data as TransportTaskSummary[])
    : [];

  const sortedTransporters = useMemo(
    () => [...transporters].sort((a, b) => a.name.localeCompare(b.name)),
    [transporters],
  );

  const handleReassignTransporter = (deliveryId: string, stepId: string, newTransporterId: string) => {
    if (!agency?.id) return;
    setReassigningStepId(stepId);

    customMutation(
      {
        url: `${SERVICES.LOGISTICS}/agencies/${agency.id}/deliveries/${deliveryId}/steps/${stepId}/reassign-transporter`,
        method: "put",
        values: { newTransporterId },
      },
      {
        onSuccess: () => {
          setReassigningStepId(null);
          deliveriesQuery.refetch();
        },
        onError: () => {
          setReassigningStepId(null);
        },
      },
    );
  };

  const handleAssignTransporter = (task: TransportTaskSummary, newTransporterId: string) => {
    if (!agency?.id) return;
    setAssigningStepId(task.stepId);

    customMutation(
      {
        url: `${SERVICES.LOGISTICS}/agencies/${agency.id}/deliveries/${task.deliveryId}/steps/${task.stepId}/assign-transporter`,
        method: "put",
        values: { newTransporterId },
      },
      {
        onSuccess: () => {
          setAssigningStepId(null);
          transportTasksQuery.refetch();
          deliveriesQuery.refetch();
        },
        onError: () => {
          setAssigningStepId(null);
        },
      },
    );
  };

  return (
    <MainLayout translations={t}>
      <div className="space-y-6">
        <div className="border-b border-slate-200">
          <nav className="-mb-px flex flex-wrap gap-6">
            {[
              { key: "current", label: "À piloter" },
              { key: "history", label: "Historique" },
              { key: "all", label: "Tout le réseau" },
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

        <TransportTaskList
          tasks={transportTasks}
          mode="agency"
          loading={transportTasksQuery.isLoading}
          title="Transports à assigner"
          subtitle="Ces colis doivent circuler entre deux points relais de votre agence. Choisissez le véhicule ou conducteur qui couvre les villes concernées."
          emptyTitle="Aucun transport à assigner"
          emptyDescription="Aucun segment relay-to-relay n’attend une décision de votre agence."
          transporterOptions={sortedTransporters}
          onAssign={handleAssignTransporter}
          busyStepId={assigningStepId}
        />

        <ActorDeliveryList
          deliveries={deliveries}
          role="agency"
          loading={deliveriesQuery.isLoading}
          title="Livraisons de mon agence"
          subtitle={
            agency
              ? `${agency.name} supervise ici les colis qui passent par ses transporteurs et ses points relais. Les étapes restent disponibles en disclosure, sans noyer la lecture opérationnelle.`
              : "Vue opérationnelle réseau pour superviser les colis, détecter les ralentissements et redistribuer un transporteur quand l’étape n’a pas encore démarré."
          }
          emptyTitle="Aucune livraison à superviser"
          emptyDescription={
            statusFilter === "current"
              ? "Aucune livraison active ou en attente n’implique actuellement votre réseau."
              : statusFilter === "history"
                ? "Aucune livraison archivée n’est encore disponible pour votre réseau."
                : "Aucune livraison n’est encore liée à votre agence."
          }
          transporterOptions={sortedTransporters}
          onReassignTransporter={handleReassignTransporter}
          reassigningStepId={reassigningStepId}
        />
      </div>
    </MainLayout>
  );
}
