// src/components/layout/header.tsx
'use client';

import React from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useList, useLogout } from '@refinedev/core';
import { Translation } from '@/utils/i18n/config.type';
import { UserRole } from '@/models';
import { resolveActiveProfilePath } from '@/components/profile/profile-routes';
import { useSessionContextStore } from '@/stores/session-context.store';
import {
    Bell,
    Menu,
    User,
    LogOut,
    Repeat,
    Building2,
    MapPin,
    Truck,
} from 'lucide-react';
import ThemeToggle from '@/components/ui/theme-toggle';

interface HeaderProps {
    translations: Translation;
}

interface Notification {
    id: number;
    message: string;
    createdAt: string;
    read: boolean;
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
                {/* Notifications dropdown */}
                <div className="mr-2 dropdown dropdown-end">
                    <label tabIndex={0} className="btn btn-ghost btn-circle indicator">
                        <Bell size={20} />
                        {unreadCount > 0 && (
                            <span className="badge badge-sm badge-primary indicator-item">{unreadCount}</span>
                        )}
                    </label>
                    <div tabIndex={0} className="dropdown-content z-[1] mt-3 card card-compact w-80 bg-base-100 shadow-lg">
                        <div className="card-body">
                            <div className="card-title">{translations.header.notifications}</div>
                            <div className="overflow-y-auto max-h-96 scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200">
                                {isLoading ? (
                                    <div className="flex justify-center py-4">
                                        <span className="loading loading-spinner loading-md"></span>
                                    </div>
                                ) : notifications.length === 0 ? (
                                    <div className="py-4 text-center text-base-content/70">
                                        <p className="text-sm">Aucune notification</p>
                                    </div>
                                ) : (
                                    notifications.map((notification) => {
                                        const notif = notification as Notification;
                                        return (
                                            <div
                                                key={notification.id}
                                                className={`py-2 border-b cursor-pointer border-base-200 hover:bg-base-200 ${!notification.read ? 'bg-base-200/50' : ''}`}
                                            >
                                                <p className="text-sm">{notification.message}</p>
                                                <p className="mt-1 text-xs text-base-content/70">
                                                    {formatTimeAgo(notif.createdAt)}
                                                </p>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                            {notifications.length > 0 && (
                                <div className="mt-2 card-actions">
                                    <button className="btn btn-primary btn-sm btn-block">
                                        Voir toutes les notifications
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* User profile dropdown - Fixed implementation */}
                <div className="dropdown dropdown-end">
                    <label tabIndex={0} className="cursor-pointer avatar avatar-placeholder">
                        <div className="w-10 rounded-full bg-neutral text-neutral-content">
                            <span className="text-xl">D</span>
                        </div>
                    </label>
                    <ul tabIndex={0} className="dropdown-content z-[1] menu menu-sm p-2 shadow bg-base-100 rounded-box w-52 mt-3">
                        <li>
                            <a className="justify-between" onClick={() => router.push(profileDestination)}>
                                <span className="flex items-center">
                                    {activeRole === UserRole.AGENCY_OWNER ? (
                                        <Building2 size={16} className="mr-2" />
                                    ) : (
                                        <User size={16} className="mr-2" />
                                    )}
                                    {translations.header.profile}
                                </span>
                            </a>
                        </li>
                        {canSwitchSessionRole && (
                            <li>
                                <a
                                    className="justify-between"
                                    onClick={() =>
                                        router.push(
                                            `/${locale}/session${isInOperationalRole ? '?step=role' : ''}`,
                                        )
                                    }
                                >
                                    <span className="flex items-center">
                                        <Repeat size={16} className="mr-2" />
                                        Changer de rôle
                                    </span>
                                </a>
                            </li>
                        )}
                        {canSwitchEntity && (
                            <li>
                                <a
                                    className="justify-between"
                                    onClick={() =>
                                        router.push(
                                            activeRole === UserRole.RELAY_POINT_REPRESENTATIVE
                                                ? `/${locale}/session?step=relay_point&role=${UserRole.RELAY_POINT_REPRESENTATIVE}`
                                                : `/${locale}/session?step=transporter&role=${UserRole.TRANSPORTER}`,
                                        )
                                    }
                                >
                                    <span className="flex items-center">
                                        <EntitySwitchIcon size={16} className="mr-2" />
                                        {entitySwitchLabel}
                                    </span>
                                </a>
                            </li>
                        )}
                        <li>
                            <a onClick={() => router.push(`/${locale}/become`)}>
                                <Repeat size={16} className="mr-2" />
                                Devenir acteur
                            </a>
                        </li>
                        <li>
                            <a onClick={handleLogout}>
                                <LogOut size={16} className="mr-2" />
                                {translations.header.logout}
                            </a>
                        </li>
                    </ul>
                </div>
            </div>
        </header>
    );
};

export { Header };
