'use client';

import React from 'react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { useSessionContextStore } from '@/stores/session-context.store';
import { translations } from '@/utils/i18n';
import {
    getEntityProfileLabel,
    getEntityKycPath,
    getEntityProfilePath,
    getEntityTypeFromRole,
    getManagerProfilePath,
    type ProfileEntityType,
} from './profile-routes';

type ProfileTabsLayoutProps = {
    children: React.ReactNode;
};

export function ProfileTabsLayout({ children }: ProfileTabsLayoutProps) {
    const pathname = usePathname();
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];
    const currentRole = useSessionContextStore((state) => state.activeRole);
    const currentAgencyId = useSessionContextStore((state) => state.activeAgencyId);
    const currentTransporterId = useSessionContextStore((state) => state.activeTransporterId);
    const currentRelayPointId = useSessionContextStore((state) => state.activeRelayPointId);
    const currentEntityType = getEntityTypeFromRole(currentRole);

    const activeEntity = (() => {
        if (pathname.endsWith('/profile/agency')) {
            return { type: 'agency' as ProfileEntityType, id: currentAgencyId };
        }
        if (pathname.endsWith('/profile/transporter')) {
            return { type: 'transporter' as ProfileEntityType, id: currentTransporterId };
        }
        if (pathname.endsWith('/profile/relay')) {
            return { type: 'relay' as ProfileEntityType, id: currentRelayPointId };
        }
        if (currentEntityType === 'agency' && currentAgencyId) {
            return { type: 'agency' as ProfileEntityType, id: currentAgencyId };
        }
        if (currentEntityType === 'transporter' && currentTransporterId) {
            return { type: 'transporter' as ProfileEntityType, id: currentTransporterId };
        }
        if (currentEntityType === 'relay' && currentRelayPointId) {
            return { type: 'relay' as ProfileEntityType, id: currentRelayPointId };
        }
        return null;
    })();

    const managerPath = getManagerProfilePath(String(locale));
    const managerActive = pathname.includes('/profile/me');
    const entityPath =
        activeEntity?.id != null
            ? getEntityProfilePath(String(locale), activeEntity.type)
            : null;
    const entityHasKyc =
        activeEntity?.type === 'agency' ||
        activeEntity?.type === 'transporter' ||
        activeEntity?.type === 'relay';
    const entityKycPath =
        activeEntity?.id != null && entityHasKyc
            ? getEntityKycPath(String(locale), activeEntity.type)
            : null;
    const entityActive = Boolean(
        activeEntity?.type &&
            ((activeEntity.type === 'agency' && pathname.endsWith('/profile/agency')) ||
                (activeEntity.type === 'transporter' && pathname.endsWith('/profile/transporter')) ||
                (activeEntity.type === 'relay' && pathname.endsWith('/profile/relay'))),
    );
    const entityKycActive = Boolean(
        (activeEntity?.type === 'agency' && pathname.includes('/profile/agency/kyc')) ||
        (activeEntity?.type === 'transporter' && pathname.includes('/profile/transporter/kyc')) ||
            (activeEntity?.type === 'relay' && pathname.includes('/profile/relay/kyc')),
    );
    const description = activeEntity
        ? "Modifiez votre profil personnel puis les informations de votre activité dans l'onglet dédié."
        : 'Modifiez ici vos informations personnelles.';
    const titleDescription = activeEntity
        ? description
        : 'Modifiez ici vos informations personnelles et les paramètres de votre compte.';

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col gap-6">
                <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="border-b border-base-300 px-6 py-5">
                        <h1 className="text-2xl font-semibold text-base-content">Profil</h1>
                        <p className="mt-1 text-sm leading-6 text-base-content/70">
                            {titleDescription}
                        </p>
                        <div className="mt-6 flex items-center gap-2 border-b border-base-300">
                            <Link
                                href={managerPath}
                                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                                    managerActive
                                        ? 'border-primary text-base-content'
                                        : 'border-transparent text-base-content/60 hover:text-base-content'
                                }`}
                            >
                                Profil personnel
                            </Link>
                            {entityPath && activeEntity && (
                                <>
                                    <Link
                                        href={entityPath}
                                        className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                                            entityActive
                                                ? 'border-primary text-base-content'
                                                : 'border-transparent text-base-content/60 hover:text-base-content'
                                        }`}
                                    >
                                        {getEntityProfileLabel(activeEntity.type, String(locale))}
                                    </Link>
                                    {entityKycPath && (
                                        <Link
                                            href={entityKycPath}
                                            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                                                entityKycActive
                                                    ? 'border-primary text-base-content'
                                                    : 'border-transparent text-base-content/60 hover:text-base-content'
                                            }`}
                                        >
                                            KYC
                                        </Link>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                    <div className="p-6">{children}</div>
                </div>
            </div>
        </MainLayout>
    );
}
