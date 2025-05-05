// src/components/layout/header.tsx
'use client'
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLogout } from '@refinedev/core';
import { Translation } from '@/utils/i18n/config.type';
import {
    Bell,
    Menu,
    User,
    LogOut,
} from 'lucide-react';
import ThemeToggle from '@components/ui/theme-toggle';

interface HeaderProps {
    translations: Translation;
}

export const Header: React.FC<HeaderProps> = ({ translations }) => {
    const router = useRouter();
    const { mutate: logout } = useLogout();

    // Gérer le clic sur le bouton de déconnexion
    const handleLogout = () => {
        logout();
    };

    // Données fictives pour les notifications
    const notifications = [
        { id: 1, text: 'Nouvelle annonce publiée', time: '2 min ago' },
        { id: 2, text: 'Nouvelle transaction', time: '10 min ago' },
        { id: 3, text: 'Problème de livraison signalé', time: '1 h ago' },
    ];

    return (
        <header className="my-2 border-2 navbar bg-base-100 rounded-2xl dark:border-gray-500">
            <div className="flex-1">
                <button className="btn btn-ghost btn-circle lg:hidden">
                    <Menu size={20} />
                </button>
            </div>

            <div className="flex-none">
                <ThemeToggle />
                {/* Notifications dropdown - Fixed implementation */}
                <div className="mr-2 dropdown dropdown-end">
                    <label tabIndex={0} className="btn btn-ghost btn-circle indicator">
                        <Bell size={20} />
                        <span className="badge badge-sm badge-primary indicator-item">3</span>
                    </label>
                    <div tabIndex={0} className="dropdown-content z-[1] mt-3 card card-compact w-80 bg-base-100 shadow-lg">
                        <div className="card-body">
                            <div className="card-title">{translations.header.notifications}</div>
                            <div className="overflow-y-auto max-h-96">
                                {notifications.map(notification => (
                                    <div key={notification.id} className="py-2 border-b cursor-pointer border-base-200 hover:bg-base-200">
                                        <p className="text-sm">{notification.text}</p>
                                        <p className="mt-1 text-xs text-base-content/70">{notification.time}</p>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-2 card-actions">
                                <button className="btn btn-primary btn-sm btn-block">
                                    Voir toutes les notifications
                                </button>
                            </div>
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
                            <a className="justify-between" onClick={() => router.push('/profile')}>
                                <span className="flex items-center">
                                    <User size={16} className="mr-2" />
                                    {translations.header.profile}
                                </span>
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