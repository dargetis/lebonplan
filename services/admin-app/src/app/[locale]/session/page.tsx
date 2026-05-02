"use client";

/**
 * Choix du contexte de session (rôle + entité) après login.
 * Voir docs/SPEC-MULTI-PROFILS-ET-FLUX-DEVENIR.md §2–3.
 * Une seule fois par session ; contexte persistant piloté par le store local.
 * État reflété dans l’URL (step, role, relayPoint, transporter) pour navigation et partage.
 */

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter, usePathname, useSearchParams } from "next/navigation";
import { useGetIdentity, usePermissions, useCustom, useLogout } from "@refinedev/core";
import { RelayPoint, Transporter, UserRole, type AppSessionRoleName } from "@/models";
import { SERVICES, REDIRECT_AFTER_LOGIN_KEY } from "@/config/services";
import { translations } from "@/utils/i18n";
import { MapPin, Truck, LogOut, ArrowLeft, Shield, Building2 } from "lucide-react";
import { getAgencyProfilePath, getRelayProfilePath, getTransporterProfilePath } from "@/components/profile/profile-routes";
import { useSessionContextStore } from "@/stores/session-context.store";

const STEP_VALUES = ["role", "relay_point", "transporter", "done"] as const;
type StepValue = (typeof STEP_VALUES)[number];

function isStepValue(s: string | null): s is StepValue {
  return s !== null && STEP_VALUES.includes(s as StepValue);
}

/** Layout sans sidebar ni header : page standalone (étape pré-dashboard) + bouton déconnexion. */
function SessionLayout({
  children,
  logoutLabel,
  locale,
}: Readonly<{ children: React.ReactNode; logoutLabel: string; locale: string }>) {
  const { mutate: logout } = useLogout();

  const handleLogout = () => {
    logout({ redirectPath: `/${locale}/login` });
  };

  return (
    <div className="flex flex-col min-h-screen bg-base-200">
      <div className="flex justify-end p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-ghost btn-sm gap-2 text-base-content/70 hover:text-base-content"
          aria-label={logoutLabel}
        >
          <LogOut size={18} />
          <span>{logoutLabel}</span>
        </button>
      </div>
      <div className="flex flex-1 flex-col justify-center px-4 py-8">
        <div className="mx-auto w-full max-w-xl">{children}</div>
      </div>
    </div>
  );
}

export default function SessionPage() {
  const { locale = "fr" } = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = translations[locale as "fr" | "en"];

  const { data: identity, isLoading: identityLoading } = useGetIdentity<{ id: string }>();
  const { data: permissions, isLoading: permissionsLoading } = usePermissions<Array<{ roleName: string } | string>>({});
  const setActiveContext = useSessionContextStore((state) => state.setActiveContext);

  const [step, setStep] = useState<StepValue>("role");
  const [selectedRole, setSelectedRole] = useState<AppSessionRoleName | null>(null);
  const [selectedRelayPointId, setSelectedRelayPointId] = useState<string | null>(null);
  const [selectedTransporterId, setSelectedTransporterId] = useState<string | null>(null);
  const hasRestoredFromUrl = useRef(false);

  const roles = Array.isArray(permissions)
    ? permissions.map((p) => (typeof p === "string" ? p : (p as { roleName?: string })?.roleName))
    : [];
  const hasAdmin = roles.includes(UserRole.ADMIN);
  const hasAgencyOwner = roles.includes(UserRole.AGENCY_OWNER);
  const hasTransporter = roles.includes(UserRole.TRANSPORTER);
  const hasRelayPointRep = roles.includes(UserRole.RELAY_POINT_REPRESENTATIVE);
  const appRoles: AppSessionRoleName[] = [];
  if (hasAdmin) appRoles.push(UserRole.ADMIN);
  if (hasAgencyOwner) appRoles.push(UserRole.AGENCY_OWNER);
  if (hasTransporter) appRoles.push(UserRole.TRANSPORTER);
  if (hasRelayPointRep) appRoles.push(UserRole.RELAY_POINT_REPRESENTATIVE);

  const { result: relayPointsResult, query: relayPointsQuery } = useCustom<RelayPoint[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/relay-points/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id && hasRelayPointRep },
  });
  const { result: transportersResult, query: transportersQuery } = useCustom<Transporter[]>({
    url: identity?.id ? `${SERVICES.LOGISTICS}/transporters/by-representant/${identity.id}` : "",
    method: "get",
    queryOptions: { enabled: !!identity?.id && hasTransporter },
  });
  const { result: agencyResult, query: agencyQuery } = useCustom<{ id: string }>({
    url: `${SERVICES.LOGISTICS}/agencies/me`,
    method: "get",
    queryOptions: { enabled: hasAgencyOwner, retry: false },
  });

  const relayPoints: RelayPoint[] = Array.isArray(relayPointsResult.data) ? relayPointsResult.data : [];
  const transporters: Transporter[] = Array.isArray(transportersResult.data) ? transportersResult.data : [];
  const currentAgencyId = agencyResult?.data?.id ?? null;

  const needRoleChoice = appRoles.length > 1;
  const currentRole = selectedRole ?? (appRoles.length === 1 ? appRoles[0] : null);
  const needRelayPointChoice = currentRole === UserRole.RELAY_POINT_REPRESENTATIVE && relayPoints.length > 1;
  const needTransporterChoice = currentRole === UserRole.TRANSPORTER && transporters.length > 1;
  const waitingForCurrentRoleContext =
    (currentRole === UserRole.AGENCY_OWNER && agencyQuery.isLoading) ||
    (currentRole === UserRole.TRANSPORTER && transportersQuery.isLoading) ||
    (currentRole === UserRole.RELAY_POINT_REPRESENTATIVE && relayPointsQuery.isLoading);

  const applyRelayPointAutoStep = () => {
    if (step !== "relay_point" || currentRole !== UserRole.RELAY_POINT_REPRESENTATIVE) return;
    if (!relayPointsQuery.isFetched) return;
    if (relayPoints.length === 0) {
      setSelectedRelayPointId(null);
      setStep("done");
      return;
    }
    if (relayPoints.length === 1) {
      setSelectedRelayPointId(relayPoints[0].id);
      setStep("done");
    }
  };

  const applyTransporterAutoStep = () => {
    if (step !== "transporter" || currentRole !== UserRole.TRANSPORTER) return;
    if (!transportersQuery.isFetched) return;
    if (transporters.length === 0) {
      setSelectedTransporterId(null);
      setStep("done");
      return;
    }
    if (transporters.length === 1) {
      setSelectedTransporterId(transporters[0].id);
      setStep("done");
    }
  };

  useEffect(() => {
    if (!identity || permissionsLoading) {
      return;
    }

    if (appRoles.length === 0) {
      router.replace(`/${locale}/become`);
    }
  }, [appRoles.length, identity, locale, permissionsLoading, router]);

  useEffect(() => {
    if (!identity?.id) return;
    if (step === "role" && !needRoleChoice && currentRole) {
      setSelectedRole(currentRole);
      if (currentRole === UserRole.RELAY_POINT_REPRESENTATIVE) {
        setStep("relay_point");
      } else if (currentRole === UserRole.TRANSPORTER) {
        setStep("transporter");
      } else {
        setStep("done");
      }
      return;
    }
    applyRelayPointAutoStep();
    applyTransporterAutoStep();
  }, [
    identity?.id,
    needRoleChoice,
    currentRole,
    step,
    relayPoints,
    relayPointsQuery.isFetched,
    transporters,
    transportersQuery.isFetched,
    locale,
  ]);

  useEffect(() => {
    if (step !== "done") return;
    if (waitingForCurrentRoleContext) return;

    // Si l'utilisateur venait d'une page protégée, y revenir directement
    const storedRedirect =
      typeof window !== "undefined"
        ? localStorage.getItem(REDIRECT_AFTER_LOGIN_KEY)
        : null;
    if (storedRedirect) {
      localStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
      router.replace(storedRedirect);
      return;
    }

    const go = (path: string) => router.replace(`/${locale}${path}`);

    if (currentRole === UserRole.RELAY_POINT_REPRESENTATIVE) {
      if (selectedRelayPointId) {
        setActiveContext({
          activeRole: currentRole,
          activeAgencyId: null,
          activeTransporterId: null,
          activeRelayPointId: selectedRelayPointId,
        });
        go(getRelayProfilePath(String(locale)).replace(`/${locale}`, ""));
        return;
      }
      if (relayPoints.length === 0) {
        setActiveContext({
          activeRole: currentRole,
          activeAgencyId: null,
          activeTransporterId: null,
          activeRelayPointId: null,
        });
        go("/become-relay-point");
        return;
      }
      if (relayPoints.length === 1) {
        const id = relayPoints[0].id;
        setActiveContext({
          activeRole: currentRole,
          activeAgencyId: null,
          activeTransporterId: null,
          activeRelayPointId: id,
        });
        go(getRelayProfilePath(String(locale)).replace(`/${locale}`, ""));
        return;
      }
    }
    if (currentRole === UserRole.TRANSPORTER) {
      if (selectedTransporterId) {
        setActiveContext({
          activeRole: currentRole,
          activeAgencyId: null,
          activeTransporterId: selectedTransporterId,
          activeRelayPointId: null,
        });
        go(getTransporterProfilePath(String(locale)).replace(`/${locale}`, ""));
        return;
      }
      if (transporters.length === 0) {
        setActiveContext({
          activeRole: currentRole,
          activeAgencyId: null,
          activeTransporterId: null,
          activeRelayPointId: null,
        });
        go("/become-transporter");
        return;
      }
      if (transporters.length === 1) {
        const id = transporters[0].id;
        setActiveContext({
          activeRole: currentRole,
          activeAgencyId: null,
          activeTransporterId: id,
          activeRelayPointId: null,
        });
        go(getTransporterProfilePath(String(locale)).replace(`/${locale}`, ""));
        return;
      }
    }
    if (currentRole === UserRole.AGENCY_OWNER) {
      if (currentAgencyId) {
        setActiveContext({
          activeRole: currentRole,
          activeAgencyId: currentAgencyId,
          activeTransporterId: null,
          activeRelayPointId: null,
        });
        go(getAgencyProfilePath(String(locale)).replace(`/${locale}`, ""));
        return;
      }
      setActiveContext({
        activeRole: currentRole,
        activeAgencyId: null,
        activeTransporterId: null,
        activeRelayPointId: null,
      });
      go("/become-agency");
      return;
    }
    if (currentRole === UserRole.ADMIN) {
      setActiveContext({
        activeRole: currentRole,
        activeAgencyId: null,
        activeTransporterId: null,
        activeRelayPointId: null,
      });
      go("/dashboard");
      return;
    }
    go("/dashboard");
  }, [
    step,
    waitingForCurrentRoleContext,
    currentRole,
    selectedRelayPointId,
    selectedTransporterId,
    relayPoints,
    transporters,
    locale,
    currentAgencyId,
    router,
    setActiveContext,
  ]);

  const handleConfirmRole = () => {
    if (!selectedRole) return;
    if (selectedRole === UserRole.RELAY_POINT_REPRESENTATIVE) {
      setStep("relay_point");
      return;
    }
    if (selectedRole === UserRole.TRANSPORTER) {
      setStep("transporter");
      return;
    }
    setStep("done");
  };

  const handleConfirmRelayPoint = () => {
    if (selectedRelayPointId) setStep("done");
  };

  const handleConfirmTransporter = () => {
    if (selectedTransporterId) setStep("done");
  };

  const handleBackToRole = () => {
    setSelectedRole(null);
    setSelectedRelayPointId(null);
    setSelectedTransporterId(null);
    setStep("role");
  };

  // Restore state from URL on mount (back/forward, shared link)
  useEffect(() => {
    if (hasRestoredFromUrl.current || !pathname?.includes("/session")) return;
    const stepParam = searchParams.get("step");
    const roleParam = searchParams.get("role");
    const relayParam = searchParams.get("relayPoint");
    const transporterParam = searchParams.get("transporter");

    if (isStepValue(stepParam)) {
      setStep(stepParam);
      hasRestoredFromUrl.current = true;
    }
    if (
      roleParam === UserRole.RELAY_POINT_REPRESENTATIVE ||
      roleParam === UserRole.TRANSPORTER ||
      roleParam === UserRole.AGENCY_OWNER ||
      roleParam === UserRole.ADMIN
    ) {
      setSelectedRole(roleParam);
    }
    if (relayParam) setSelectedRelayPointId(relayParam);
    if (transporterParam) setSelectedTransporterId(transporterParam);
  }, [pathname, searchParams]);

  // Sync state to URL when step or selections change (skip when step=done to avoid racing with redirect)
  useEffect(() => {
    if (!pathname || step === "done") return;
    const params = new URLSearchParams();
    params.set("step", step);
    if (selectedRole) params.set("role", selectedRole);
    if (selectedRelayPointId) params.set("relayPoint", selectedRelayPointId);
    if (selectedTransporterId) params.set("transporter", selectedTransporterId);
    const desiredQs = params.toString();
    const currentQs = searchParams.toString();
    if (desiredQs !== currentQs) {
      router.replace(desiredQs ? `${pathname}?${desiredQs}` : pathname, { scroll: false });
    }
  }, [step, selectedRole, selectedRelayPointId, selectedTransporterId, pathname, router, searchParams]);

  if (identityLoading || permissionsLoading) {
    return (
      <SessionLayout logoutLabel={t.header.logout} locale={String(locale)}>
        <div className="flex items-center justify-center h-96">
          <p className="text-base-content/70">{t.session.loading}</p>
        </div>
      </SessionLayout>
    );
  }

  if (!identity) {
    return (
      <SessionLayout logoutLabel={t.header.logout} locale={String(locale)}>
        <div className="flex items-center justify-center h-96">
          <p className="text-base-content/70">{t.session.loading}</p>
        </div>
      </SessionLayout>
    );
  }

  if (appRoles.length === 0) {
    router.replace(`/${locale}/dashboard`);
    return (
      <SessionLayout logoutLabel={t.header.logout} locale={String(locale)}>
        <div className="flex items-center justify-center h-96">
          <p className="text-base-content/70">{t.session.redirecting}</p>
        </div>
      </SessionLayout>
    );
  }

  const titleAndSubtitle =
    step === "role"
      ? { title: t.session.titleRole, subtitle: t.session.subtitleRole }
      : step === "relay_point"
        ? { title: t.session.titleRelayPoint, subtitle: t.session.subtitleRelayPoint }
      : step === "transporter"
          ? { title: t.session.titleTransporter, subtitle: t.session.subtitleTransporter }
          : { title: "", subtitle: "" };

  return (
    <SessionLayout logoutLabel={t.header.logout} locale={String(locale)}>
      <div className="py-6 px-4">
        {(step === "role" && needRoleChoice) ||
        (step === "relay_point" && needRelayPointChoice) ||
        (step === "transporter" && needTransporterChoice) ? (
          <>
            <h1 className="text-2xl font-bold mb-2">{titleAndSubtitle.title}</h1>
            <p className="text-base-content/70 mb-6">{titleAndSubtitle.subtitle}</p>
          </>
        ) : null}

        {step === "role" && needRoleChoice && (
          <div className="space-y-4">
            <p className="font-medium">{t.session.whichRole}</p>
            <div className="flex flex-col gap-3">
              {appRoles.map((role) => (
                <label
                  key={role}
                  className={`card cursor-pointer border-2 transition-all ${
                    selectedRole === role ? "border-primary bg-primary/10" : "border-base-300"
                  }`}
                >
                  <div className="card-body flex-row items-center gap-4">
                    <input
                      type="radio"
                      name="session-role"
                      className="radio radio-primary"
                      checked={selectedRole === role}
                      onChange={() => setSelectedRole(role)}
                    />
                    {role === UserRole.RELAY_POINT_REPRESENTATIVE ? (
                      <>
                        <MapPin size={24} />
                        <span>{t.session.roleRelayPoint}</span>
                      </>
                    ) : role === UserRole.TRANSPORTER ? (
                      <>
                        <Truck size={24} />
                        <span>{t.session.roleTransporter}</span>
                      </>
                    ) : role === UserRole.AGENCY_OWNER ? (
                      <>
                        <Building2 size={24} />
                        <span>{t.session.roleAgency}</span>
                      </>
                    ) : (
                      <>
                        <Shield size={24} />
                        <span>{t.session.roleAdmin}</span>
                      </>
                    )}
                  </div>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary mt-4"
              onClick={handleConfirmRole}
              disabled={!selectedRole}
            >
              {t.session.continue}
            </button>
          </div>
        )}

        {step === "relay_point" && needRelayPointChoice && (
          <div className="space-y-4">
            {needRoleChoice && (
              <button type="button" className="btn btn-ghost btn-sm gap-2 mb-2" onClick={handleBackToRole}>
                <ArrowLeft size={18} />
                {t.session.back}
              </button>
            )}
            <p className="font-medium">{t.session.whichRelayPoint}</p>
            <div className="flex flex-col gap-3">
              {relayPoints.map((rp) => (
                <label
                  key={rp.id}
                  className={`card cursor-pointer border-2 transition-all ${
                    selectedRelayPointId === rp.id ? "border-primary bg-primary/10" : "border-base-300"
                  }`}
                >
                  <div className="card-body flex-row items-center gap-4">
                    <input
                      type="radio"
                      name="session-relay-point"
                      className="radio radio-primary"
                      checked={selectedRelayPointId === rp.id}
                      onChange={() => setSelectedRelayPointId(rp.id)}
                    />
                    <MapPin size={24} />
                    <div>
                      <div className="font-semibold">{rp.name}</div>
                      <div className="text-sm opacity-70">
                        {rp.address}, {rp.city}
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary mt-4"
              onClick={handleConfirmRelayPoint}
              disabled={!selectedRelayPointId}
            >
              {t.session.continue}
            </button>
          </div>
        )}

        {step === "transporter" && needTransporterChoice && (
          <div className="space-y-4">
            {needRoleChoice && (
              <button type="button" className="btn btn-ghost btn-sm gap-2 mb-2" onClick={handleBackToRole}>
                <ArrowLeft size={18} />
                {t.session.back}
              </button>
            )}
            <p className="font-medium">{t.session.whichTransporter}</p>
            <div className="flex flex-col gap-3">
              {transporters.map((tr) => (
                <label
                  key={tr.id}
                  className={`card cursor-pointer border-2 transition-all ${
                    selectedTransporterId === tr.id ? "border-primary bg-primary/10" : "border-base-300"
                  }`}
                >
                  <div className="card-body flex-row items-center gap-4">
                    <input
                      type="radio"
                      name="session-transporter"
                      className="radio radio-primary"
                      checked={selectedTransporterId === tr.id}
                      onChange={() => setSelectedTransporterId(tr.id)}
                    />
                    <Truck size={24} />
                    <div>
                      <div className="font-semibold">{tr.name}</div>
                      <div className="text-sm opacity-70">{tr.type}</div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary mt-4"
              onClick={handleConfirmTransporter}
              disabled={!selectedTransporterId}
            >
              {t.session.continue}
            </button>
          </div>
        )}

        {(step === "done" || (!needRoleChoice && !needRelayPointChoice && !needTransporterChoice)) && (
          <div className="flex items-center justify-center h-48">
            <p className="text-base-content/70">{t.session.redirecting}</p>
          </div>
        )}
      </div>
    </SessionLayout>
  );
}
