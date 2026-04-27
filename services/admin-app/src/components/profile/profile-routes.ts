import { UserRole } from '@/models';

export type ProfileEntityType = 'agency' | 'transporter' | 'relay';

export function getEntityProfileLabel(
    entityType: ProfileEntityType,
    locale: string,
): string {
    const fr = {
        agency: "Profil de l'agence",
        transporter: 'Profil du transporteur',
        relay: 'Profil du point relais',
    } as const;
    const en = {
        agency: 'Agency profile',
        transporter: 'Transporter profile',
        relay: 'Relay point profile',
    } as const;

    return (locale === 'en' ? en : fr)[entityType];
}

export function getEntityProfilePath(
    locale: string,
    entityType: ProfileEntityType,
): string {
    return `/${locale}/profile/${entityType}`;
}

export function getEntityKycPath(
    locale: string,
    entityType: ProfileEntityType,
): string {
    return `/${locale}/profile/${entityType}/kyc`;
}

export function getManagerProfilePath(locale: string): string {
    return `/${locale}/profile/me`;
}

export function getAgencyProfilePath(locale: string): string {
    return getEntityProfilePath(locale, 'agency');
}

export function getTransporterProfilePath(locale: string): string {
    return getEntityProfilePath(locale, 'transporter');
}

export function getTransporterKycPath(locale: string): string {
    return getEntityKycPath(locale, 'transporter');
}

export function getRelayProfilePath(locale: string): string {
    return getEntityProfilePath(locale, 'relay');
}

export function getRelayKycPath(locale: string): string {
    return getEntityKycPath(locale, 'relay');
}

export function getAgencyKycPath(locale: string): string {
    return getEntityKycPath(locale, 'agency');
}

type ProfileContext = {
    locale: string;
    currentRole?: string | null;
    currentAgencyId?: string | null;
    currentRelayPointId?: string | null;
    currentTransporterId?: string | null;
};

export function resolveActiveProfilePath({
    locale,
    currentRole,
    currentAgencyId,
    currentRelayPointId,
    currentTransporterId,
}: ProfileContext): string {
    switch (currentRole) {
        case UserRole.AGENCY_OWNER:
            return currentAgencyId ? getAgencyProfilePath(locale) : getManagerProfilePath(locale);
        case UserRole.TRANSPORTER:
            return currentTransporterId ? getTransporterProfilePath(locale) : getManagerProfilePath(locale);
        case UserRole.RELAY_POINT_REPRESENTATIVE:
            return currentRelayPointId ? getRelayProfilePath(locale) : getManagerProfilePath(locale);
        default:
            return getManagerProfilePath(locale);
    }
}

export function getEntityTypeFromRole(role?: string | null): ProfileEntityType | null {
    if (role === UserRole.AGENCY_OWNER) return 'agency';
    if (role === UserRole.TRANSPORTER) return 'transporter';
    if (role === UserRole.RELAY_POINT_REPRESENTATIVE) return 'relay';
    return null;
}
