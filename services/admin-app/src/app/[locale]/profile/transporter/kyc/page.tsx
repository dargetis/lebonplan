"use client";

import React, { useMemo } from "react";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import { ActorKycWorkspace } from "@/components/kyc/actor-kyc-workspace";
import { useSessionContextStore } from "@/stores/session-context.store";
import type { Transporter } from "@/models";

export default function TransporterKycPage() {
  const { data: identity } = useGetIdentity<{ id?: string }>();
  const entityId = useSessionContextStore((state) => state.activeTransporterId);
  const { result, query } = useCustom<Transporter[]>({
    url: identity?.id ? `${LOGISTICS_SERVICE_URL}/transporters/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id },
  });

  const transporter = useMemo(
    () => (entityId && Array.isArray(result?.data) ? result.data.find((item) => item.id === entityId) : undefined),
    [entityId, result?.data],
  );

  if (query.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (!transporter) {
    return (
      <div className="alert alert-warning">
        <span>Transporteur introuvable pour cette session.</span>
      </div>
    );
  }

  return (
    <ActorKycWorkspace
      actorId={transporter.id}
      actorName={transporter.name}
      actorLabel="Transporteur"
      actorType="transporter"
      kycStatus={transporter.kycStatus}
      mode="profile"
      refreshActor={query.refetch}
    />
  );
}
