// src/components/layout/header.tsx
'use client';

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useGetIdentity, useLogout, usePermissions, useList } from '@refinedev/core';
import { Translation } from '@/utils/i18n/config.type';
import { UserRole } from '@/models';
import {
    Bell,
    Menu,
    User,
    LogOut,
    Repeat,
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
    const { data: permissions } = usePermissions<Array<{ roleName: string } | string>>({});
    const { data: identity } = useGetIdentity<{ currentRole?: string }>({});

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
    const roleNames =
        permissions?.map((permission) =>
            typeof permission === 'string' ? permission : permission?.roleName,
        ).filter((roleName): roleName is string => Boolean(roleName)) ?? [];
    const nonUserRoles = roleNames.filter((roleName) => roleName !== UserRole.USER);
    const canSwitchSessionRole = new Set(nonUserRoles).size > 1;
    const isInOperationalRole =
        identity?.currentRole === UserRole.TRANSPORTER ||
        identity?.currentRole === UserRole.RELAY_POINT_REPRESENTATIVE;

    // Gérer le clic sur le bouton de déconnexion
    const handleLogout = () => {
        logout();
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
                            <a className="justify-between" onClick={() => router.push(`/${locale}/profile`)}>
                                <span className="flex items-center">
                                    <User size={16} className="mr-2" />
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
