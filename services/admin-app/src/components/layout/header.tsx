// src/components/layout/header.tsx
'use client';

import React from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useList, useLogout } from '@refinedev/core';
import { Translation } from '@/utils/i18n/config.type';
import { Notification, UserRole } from '@/models';
import { resolveActiveProfilePath } from '@/components/profile/profile-routes';
import { useSessionContextStore } from '@/stores/session-context.store';
import {
    Bell,
    BellRing,
    Check,
    ChevronRight,
    Clock3,
    Inbox,
    Menu,
    User,
    LogOut,
    Repeat,
    Building2,
    MapPin,
    Truck,
} from 'lucide-react';
import ThemeToggle from '@/components/ui/theme-toggle';
import { axiosInstance } from '@/utils/axios-instance';
import { NOTIFICATIONS_SERVICE_URL } from '@/config/services';

interface HeaderProps {
    translations: Translation;
}

const Header: React.FC<HeaderProps> = ({ translations }) => {
    const router = useRouter();
    const { locale = 'fr' } = useParams();
    const { mutate: logout } = useLogout();

    // Récupérer les notifications depuis l'API
    const { result: notificationsResult, query: notificationsQuery } = useList<Notification>({
        resource: 'notifications',
        pagination: {
            currentPage: 1,
            pageSize: 10,
            mode: 'server',
        },
    });

    const notifications = (notificationsResult?.data || []) as Notification[];
    const isLoading = notificationsQuery.isLoading;
    const unreadCount = notifications.filter((n: Notification) => !n.read).length;
    const hasUnreadNotifications = unreadCount > 0;
    const roles = useSessionContextStore((state) => state.roles);
    const activeRole = useSessionContextStore((state) => state.activeRole);
    const activeAgencyId = useSessionContextStore((state) => state.activeAgencyId);
    const activeTransporterId = useSessionContextStore((state) => state.activeTransporterId);
    const activeRelayPointId = useSessionContextStore((state) => state.activeRelayPointId);
    const transporters = useSessionContextStore((state) => state.transporters);
    const relayPoints = useSessionContextStore((state) => state.relayPoints);
    const roleNames = roles.map((role) => role.roleName);
    const nonUserRoles = roleNames.filter((roleName) => roleName !== UserRole.USER);
    const canSwitchSessionRole = new Set(nonUserRoles).size > 1;
    const isInOperationalRole =
        activeRole === UserRole.TRANSPORTER || activeRole === UserRole.RELAY_POINT_REPRESENTATIVE;
    const relayPointCount = relayPoints.length;
    const transporterCount = transporters.length;
    const canSwitchEntity =
        ((activeRole === UserRole.RELAY_POINT_REPRESENTATIVE && relayPointCount > 1) ||
            (activeRole === UserRole.TRANSPORTER && transporterCount > 1));
    const entitySwitchLabel =
        activeRole === UserRole.RELAY_POINT_REPRESENTATIVE
            ? 'Changer de point relais'
            : 'Changer de transporteur';
    const EntitySwitchIcon =
        activeRole === UserRole.RELAY_POINT_REPRESENTATIVE ? MapPin : Truck;
    const activeRoleLabel = activeRole ? String(activeRole).replace(/_/g, ' ').toLowerCase() : 'profil actif';
    const profileDestination = resolveActiveProfilePath({
        locale: String(locale),
        currentRole: activeRole,
        currentAgencyId: activeAgencyId,
        currentRelayPointId: activeRelayPointId,
        currentTransporterId: activeTransporterId,
    });

    // Gérer le clic sur le bouton de déconnexion
    const handleLogout = () => {
        logout({ redirectPath: `/${locale}/login` });
    };

    const markNotificationRead = async (notification: Notification) => {
        if (notification.read) {
            return;
        }

        try {
            await axiosInstance.post(`${NOTIFICATIONS_SERVICE_URL}/notifications/me/${notification.id}/read`);
            await notificationsQuery.refetch();
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    };

    // Formater la date relative
    const formatTimeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

        if (diffInSeconds < 60) return `${diffInSeconds}s`;
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} h`;
        return `${Math.floor(diffInSeconds / 86400)} j`;
    };

    return (
        <header className="my-2 border-2 navbar bg-base-100 rounded-2xl dark:border-gray-500">
            <div className="flex-1">
                <button className="btn btn-ghost btn-circle lg:hidden">
                    <Menu size={20} />
                </button>
            </div>

            <div className="flex-none">
                <ThemeToggle />
                <div className="mr-2 dropdown dropdown-end">
                    <label
                        tabIndex={0}
                        className="btn btn-ghost btn-circle indicator border border-transparent hover:border-primary/20 hover:bg-primary/10"
                        aria-label={translations.header.notifications}
                    >
                        {hasUnreadNotifications ? (
                            <BellRing size={20} className="text-primary" />
                        ) : (
                            <Bell size={20} />
                        )}
                        {unreadCount > 0 && (
                            <span className="badge badge-sm badge-primary indicator-item min-w-5 rounded-full px-1">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </label>
                    <div
                        tabIndex={0}
                        className="dropdown-content z-[60] mt-3 w-[22rem] overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-2xl shadow-base-content/10"
                    >
                        <div className="border-b border-base-200 bg-base-200/40 px-4 py-3">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-base-content">
                                        {translations.header.notifications}
                                    </p>
                                    <p className="text-xs text-base-content/60">
                                        {hasUnreadNotifications
                                            ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`
                                            : 'Tout est à jour'}
                                    </p>
                                </div>
                                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-base-100 text-primary shadow-sm">
                                    <Bell size={17} />
                                </span>
                            </div>
                        </div>

                        <div className="max-h-96 overflow-y-auto p-2 scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-transparent">
                            <div className="space-y-1">
                                {isLoading ? (
                                    <div className="flex items-center justify-center gap-3 py-8 text-sm text-base-content/60">
                                        <span className="loading loading-spinner loading-sm"></span>
                                        Chargement des notifications
                                    </div>
                                ) : notifications.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                                        <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-base-200 text-base-content/50">
                                            <Inbox size={22} />
                                        </span>
                                        <p className="text-sm font-medium text-base-content">Aucune notification</p>
                                        <p className="mt-1 text-xs leading-5 text-base-content/60">
                                            Les prochaines alertes importantes apparaîtront ici.
                                        </p>
                                    </div>
                                ) : (
                                    notifications.map((notification) => {
                                        const notif = notification as Notification;
                                        return (
                                            <button
                                                type="button"
                                                key={notification.id}
                                                className={`group grid w-full grid-cols-[auto_1fr_auto] gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-base-200/70 ${!notification.read ? 'bg-primary/10' : 'bg-transparent'}`}
                                                onClick={() => void markNotificationRead(notification)}
                                            >
                                                <span
                                                    className={`mt-1 h-2.5 w-2.5 rounded-full ${!notification.read ? 'bg-primary' : 'bg-base-300'}`}
                                                    aria-hidden="true"
                                                />
                                                <span className="min-w-0">
                                                    <span className="line-clamp-2 text-sm leading-5 text-base-content">
                                                        {notification.message}
                                                    </span>
                                                    <span className="mt-2 flex items-center gap-1.5 text-xs text-base-content/55">
                                                        <Clock3 size={13} />
                                                        {formatTimeAgo(notif.createdAt)}
                                                    </span>
                                                </span>
                                                <ChevronRight
                                                    size={16}
                                                    className="mt-1 text-base-content/30 transition group-hover:translate-x-0.5 group-hover:text-primary"
                                                />
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {notifications.length > 0 && (
                            <div className="border-t border-base-200 bg-base-100 p-2">
                                <button
                                    type="button"
                                    className="btn btn-ghost btn-sm w-full justify-between"
                                    onClick={() => router.push(`/${locale}/notifications`)}
                                >
                                    Voir toutes les notifications
                                    <ChevronRight size={15} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="dropdown dropdown-end">
                    <label
                        tabIndex={0}
                        className="group flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-base-300 bg-base-200 text-base-content shadow-sm transition hover:border-primary/30 hover:bg-primary/10"
                        aria-label={translations.header.profile}
                    >
                        <User size={18} className="transition group-hover:text-primary" />
                    </label>
                    <div
                        tabIndex={0}
                        className="dropdown-content z-[60] mt-3 w-72 overflow-hidden rounded-xl border border-base-300 bg-base-100 p-2 shadow-2xl shadow-base-content/10"
                    >
                        <div className="mb-2 rounded-lg bg-base-200/60 px-3 py-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                                    {activeRole === UserRole.AGENCY_OWNER ? (
                                        <Building2 size={19} />
                                    ) : (
                                        <User size={19} />
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-base-content">
                                        {translations.header.profile}
                                    </p>
                                    <p className="truncate text-xs text-base-content/60">
                                        {activeRoleLabel}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <button
                                type="button"
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-base-200"
                                onClick={() => router.push(profileDestination)}
                            >
                                <span className="flex items-center">
                                    {activeRole === UserRole.AGENCY_OWNER ? (
                                        <Building2 size={16} className="mr-3 text-base-content/60" />
                                    ) : (
                                        <User size={16} className="mr-3 text-base-content/60" />
                                    )}
                                    {translations.header.profile}
                                </span>
                                <ChevronRight size={15} className="text-base-content/35" />
                            </button>
                            {canSwitchSessionRole && (
                                <button
                                    type="button"
                                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-base-200"
                                    onClick={() =>
                                        router.push(
                                            `/${locale}/session${isInOperationalRole ? '?step=role' : ''}`,
                                        )
                                    }
                                >
                                    <span className="flex items-center">
                                        <Repeat size={16} className="mr-3 text-base-content/60" />
                                        Changer de rôle
                                    </span>
                                    <ChevronRight size={15} className="text-base-content/35" />
                                </button>
                            )}
                            {canSwitchEntity && (
                                <button
                                    type="button"
                                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-base-200"
                                    onClick={() =>
                                        router.push(
                                            activeRole === UserRole.RELAY_POINT_REPRESENTATIVE
                                                ? `/${locale}/session?step=relay_point&role=${UserRole.RELAY_POINT_REPRESENTATIVE}`
                                                : `/${locale}/session?step=transporter&role=${UserRole.TRANSPORTER}`,
                                        )
                                    }
                                >
                                    <span className="flex items-center">
                                        <EntitySwitchIcon size={16} className="mr-3 text-base-content/60" />
                                        {entitySwitchLabel}
                                    </span>
                                    <ChevronRight size={15} className="text-base-content/35" />
                                </button>
                            )}
                            <button
                                type="button"
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-base-200"
                                onClick={() => router.push(`/${locale}/become`)}
                            >
                                <span className="flex items-center">
                                    <Check size={16} className="mr-3 text-base-content/60" />
                                    Devenir acteur
                                </span>
                                <ChevronRight size={15} className="text-base-content/35" />
                            </button>
                        </div>

                        <div className="mt-2 border-t border-base-200 pt-2">
                            <button
                                type="button"
                                className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm text-error transition hover:bg-error/10"
                                onClick={handleLogout}
                            >
                                <LogOut size={16} className="mr-3" />
                                {translations.header.logout}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};

export { Header };
