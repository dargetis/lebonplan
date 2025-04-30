// Version à copier
// src/components/layout/header.tsx
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLogout } from '@refinedev/core';
import { Translation } from '@/utils/i18n/config.type';
import {
    Bell,
    Menu,
    User,
    LogOut
} from 'lucide-react';

interface HeaderProps {
    translations: Translation;
}

export const Header: React.FC<HeaderProps> = ({ translations }) => {
    const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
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
        <header className="navbar bg-base-100 border-2 my-2 rounded-2xl">
            <div className="flex-1">
                <button className="btn btn-ghost btn-circle lg:hidden">
                    <Menu size={20} />
                </button>
            </div>

            <div className="flex-none">
                {/* Notifications dropdown */}
                <div className="mr-2 dropdown dropdown-end">
                    <div
                        tabIndex={0}
                        className="btn btn-ghost btn-circle indicator"
                        onClick={() => setNotificationsOpen(!notificationsOpen)}
                    >
                        <Bell size={20} />
                        <span className="badge badge-sm badge-primary indicator-item">3</span>
                    </div>

                    {notificationsOpen && (
                        <div
                            tabIndex={0}
                            className="mt-3 z-[1] card card-compact dropdown-content w-80 bg-base-100 shadow-lg"
                        >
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
                    )}
                </div>

                {/* User profile dropdown */}
                <div className="dropdown dropdown-end">
                    <div
                        tabIndex={0}
                        className="btn btn-ghost btn-circle avatar"
                        onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    >
                        <div className="flex items-center justify-center w-10 font-bold rounded-full bg-primary text-primary-content">
                            A
                        </div>
                    </div>

                    {profileDropdownOpen && (
                        <ul
                            tabIndex={0}
                            className="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-52"
                        >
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
                    )}
                </div>
            </div>
        </header>
    );
};