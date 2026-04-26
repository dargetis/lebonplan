"use client";

import React, { useMemo } from "react";
import { useCustom, useGetIdentity } from "@refinedev/core";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import { ActorKycWorkspace } from "@/components/kyc/actor-kyc-workspace";
import { useSessionContextStore } from "@/stores/session-context.store";
import type { RelayPoint } from "@/models";

export default function RelayKycPage() {
  const { data: identity } = useGetIdentity<{ id?: string }>();
  const entityId = useSessionContextStore((state) => state.activeRelayPointId);
  const { result, query } = useCustom<RelayPoint[]>({
    url: identity?.id ? `${LOGISTICS_SERVICE_URL}/relay-points/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id },
  });

  const relayPoint = useMemo(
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

  if (!relayPoint) {
    return (
      <div className="alert alert-warning">
        <span>Point relais introuvable pour cette session.</span>
      </div>
    );
  }

  return (
    <ActorKycWorkspace
      actorId={relayPoint.id}
      actorName={relayPoint.name}
      actorLabel="Point relais"
      actorType="relay-point"
      kycStatus={relayPoint.kycStatus}
      mode="profile"
      refreshActor={query.refetch}
    />
  );
}
