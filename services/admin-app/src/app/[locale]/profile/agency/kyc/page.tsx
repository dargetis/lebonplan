"use client";

import React from "react";
import { useCustom } from "@refinedev/core";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import { ActorKycWorkspace } from "@/components/kyc/actor-kyc-workspace";
import { useSessionContextStore } from "@/stores/session-context.store";
import type { Agency } from "@/models";

export default function AgencyKycPage() {
  const entityId = useSessionContextStore((state) => state.activeAgencyId);
  const { result, query } = useCustom<Agency>({
    url: `${LOGISTICS_SERVICE_URL}/agencies/me`,
    method: "get",
    queryOptions: { enabled: true, retry: false },
  });

  const agency = entityId && result?.data?.id === entityId ? result.data : result?.data;

  if (query.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (!agency) {
    return (
      <div className="alert alert-warning">
        <span>Agence introuvable pour cette session.</span>
      </div>
    );
  }

  return (
    <ActorKycWorkspace
      actorId={agency.id}
      actorName={agency.name}
      actorLabel="Agence"
      actorType="agency"
      kycStatus={agency.kycStatus}
      mode="profile"
      refreshActor={query.refetch}
    />
  );
}
