'use client';

import { useEffect, useMemo } from 'react';
import { useCustom, useGetIdentity, usePermissions } from '@refinedev/core';
import { SERVICES } from '@/config/services';
import { type Agency, type RelayPoint, type Role, type Transporter, type User, UserRole } from '@/models';
import { useSessionContextStore } from '@/stores/session-context.store';

export function SessionContextProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const { data: identity, isLoading: isIdentityLoading } = useGetIdentity<User>();
  const { data: permissions } = usePermissions<Array<{ roleName: string } | string>>({});

  const storeUserId = useSessionContextStore((state) => state.user?.id ?? null);
  const activeRole = useSessionContextStore((state) => state.activeRole);
  const activeAgencyId = useSessionContextStore((state) => state.activeAgencyId);
  const activeTransporterId = useSessionContextStore((state) => state.activeTransporterId);
  const activeRelayPointId = useSessionContextStore((state) => state.activeRelayPointId);
  const syncSnapshot = useSessionContextStore((state) => state.syncSnapshot);
  const setActiveContext = useSessionContextStore((state) => state.setActiveContext);
  const clearSessionContext = useSessionContextStore((state) => state.clearSessionContext);

  const roles = useMemo(
    () =>
      Array.isArray(permissions)
        ? permissions
            .map((permission) => (typeof permission === 'string' ? permission : permission?.roleName))
            .filter((roleName): roleName is string => Boolean(roleName))
            .map((roleName, index) => ({ id: index + 1, roleName: roleName as Role['roleName'] }))
        : [],
    [permissions],
  );

  const nonUserRoles = Array.from(
    new Set(roles.map((role) => role.roleName).filter((roleName) => roleName !== UserRole.USER)),
  );
  const hasAgencyOwner = nonUserRoles.includes(UserRole.AGENCY_OWNER);
  const hasTransporter = nonUserRoles.includes(UserRole.TRANSPORTER);
  const hasRelayPoint = nonUserRoles.includes(UserRole.RELAY_POINT_REPRESENTATIVE);

  const { result: agencyResult, query: agencyQuery } = useCustom<Agency>({
    url: `${SERVICES.LOGISTICS}/agencies/me`,
    method: 'get',
    queryOptions: { enabled: hasAgencyOwner, retry: false },
  });
  const { result: transportersResult, query: transportersQuery } = useCustom<Transporter[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/transporters/by-representant/${identity.id}` : '',
    method: 'get',
    queryOptions: { enabled: !!identity?.id && hasTransporter },
  });
  const { result: relayPointsResult, query: relayPointsQuery } = useCustom<RelayPoint[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/relay-points/by-representant/${identity.id}` : '',
    method: 'get',
    queryOptions: { enabled: !!identity?.id && hasRelayPoint },
  });

  useEffect(() => {
    // Attendre que identity soit résolu avant d'agir :
    // au premier render identity = null même si l'utilisateur est authentifié.
    if (isIdentityLoading) {
      return;
    }

    if (!identity) {
      clearSessionContext();
      return;
    }

    if (storeUserId && storeUserId !== identity.id) {
      clearSessionContext();
    }
  }, [clearSessionContext, identity, isIdentityLoading, storeUserId]);

  useEffect(() => {
    if (!identity) {
      return;
    }

    const agencies = agencyQuery.isFetched && agencyResult?.data ? [agencyResult.data] : [];
    const transporters =
      transportersQuery.isFetched && Array.isArray(transportersResult?.data) ? transportersResult.data : [];
    const relayPoints =
      relayPointsQuery.isFetched && Array.isArray(relayPointsResult?.data) ? relayPointsResult.data : [];

    syncSnapshot({
      user: identity,
      roles,
      agencies,
      transporters,
      relayPoints,
    });
  }, [
    agencyQuery.isFetched,
    agencyResult?.data,
    identity,
    relayPointsQuery.isFetched,
    relayPointsResult?.data,
    roles,
    syncSnapshot,
    transportersQuery.isFetched,
    transportersResult?.data,
  ]);

  useEffect(() => {
    if (!identity) {
      return;
    }

    // Ne pas recalculer tant que les permissions ne sont pas encore chargées,
    // sinon nonUserRoles = [] et activeRole serait écrasé à null prématurément.
    if (permissions === undefined) {
      return;
    }

    const nextActiveRole =
      activeRole && nonUserRoles.some((roleName) => roleName === activeRole)
        ? activeRole
        : nonUserRoles.length === 1
          ? nonUserRoles[0]
          : null;

    const agencies = agencyQuery.isFetched && agencyResult?.data ? [agencyResult.data] : [];
    const transporters =
      transportersQuery.isFetched && Array.isArray(transportersResult?.data) ? transportersResult.data : [];
    const relayPoints =
      relayPointsQuery.isFetched && Array.isArray(relayPointsResult?.data) ? relayPointsResult.data : [];

    const nextActiveAgencyId =
      agencies.length === 0
        ? null
        : activeAgencyId && agencies.some((agency) => agency.id === activeAgencyId)
          ? activeAgencyId
          : agencies[0].id;

    const nextActiveTransporterId =
      transporters.length === 0
        ? null
        : activeTransporterId && transporters.some((transporter) => transporter.id === activeTransporterId)
          ? activeTransporterId
          : transporters.length === 1
            ? transporters[0].id
            : null;

    const nextActiveRelayPointId =
      relayPoints.length === 0
        ? null
        : activeRelayPointId && relayPoints.some((relayPoint) => relayPoint.id === activeRelayPointId)
          ? activeRelayPointId
          : relayPoints.length === 1
            ? relayPoints[0].id
            : null;

    setActiveContext({
      activeRole: nextActiveRole,
      activeAgencyId: nextActiveAgencyId,
      activeTransporterId: nextActiveTransporterId,
      activeRelayPointId: nextActiveRelayPointId,
    });
  }, [
    activeAgencyId,
    activeRelayPointId,
    activeRole,
    activeTransporterId,
    agencyQuery.isFetched,
    agencyResult?.data,
    identity,
    nonUserRoles,
    permissions,
    relayPointsQuery.isFetched,
    relayPointsResult?.data,
    setActiveContext,
    transportersQuery.isFetched,
    transportersResult?.data,
  ]);

  return <>{children}</>;
}
