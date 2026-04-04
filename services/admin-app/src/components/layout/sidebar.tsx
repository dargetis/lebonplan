"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePermissions, useGetIdentity } from "@refinedev/core";
import { Translation } from '@/utils/i18n/config.type';
import { UserRole } from '@/models';
import {
    LayoutDashboard,
    Users,
    Megaphone,
    Truck,
    ShoppingCart,
    LayoutPanelLeft,
    CreditCard,
    MapPin,
    Bike,
    Shield,
    DollarSign,
    Settings,
    Package,
    Building2,
    QrCode
} from 'lucide-react';
import Image from 'next/image';

interface SidebarProps {
    translations: Translation;
}

export const Sidebar: React.FC<SidebarProps> = ({ translations }) => {
    const pathname = usePathname();
    // Extraire la locale depuis le pathname (ex: /fr/dashboard -> fr)
    const locale = pathname.split('/')[1] || 'fr';
    const isActive = (href: string) => `${pathname}`.endsWith(href);

    const { data: permissions, isLoading: permissionsLoading, error: permissionsError } =
        usePermissions<Array<{ roleName: string } | string>>({});
    const { data: identity } = useGetIdentity<{ currentRole?: string }>({});
    const currentRole = identity?.currentRole;

    if (process.env.NODE_ENV === "development") {
        console.debug("[Sidebar] permissions", {
            permissions,
            permissionsLoading,
            permissionsError,
        });
    }

    const hasRole = (role: string) =>
        permissions?.some((permission) =>
            typeof permission === "string"
                ? permission === role
                : permission?.roleName === role,
        ) ?? false;

    const isAdmin = hasRole(UserRole.ADMIN);
    const isAgencyOwner = hasRole(UserRole.AGENCY_OWNER);
    const isTransporter = hasRole(UserRole.TRANSPORTER);
    const isRelayPointRep = hasRole(UserRole.RELAY_POINT_REPRESENTATIVE);
    const availableRoles = [
        isAdmin ? UserRole.ADMIN : null,
        isAgencyOwner ? UserRole.AGENCY_OWNER : null,
        isTransporter ? UserRole.TRANSPORTER : null,
        isRelayPointRep ? UserRole.RELAY_POINT_REPRESENTATIVE : null,
    ].filter((role): role is UserRole => Boolean(role));
    const activeRole =
        (currentRole && availableRoles.includes(currentRole as UserRole) ? (currentRole as UserRole) : null) ??
        (availableRoles.length === 1 ? availableRoles[0] : null);

    const canSeeDashboard = isAdmin && activeRole === UserRole.ADMIN;
    const canManageUsers = isAdmin;
    const canManageRoles = isAdmin;
    const canListAgencies = isAdmin;
    const canListTransporters = isAdmin;
    const canListRelayPoints = isAdmin;
    const canManagePricingCatalog = isAdmin;
    const canListDeliveriesGlobal = isAdmin;
    const canAccessMyAgency = isAgencyOwner && activeRole === UserRole.AGENCY_OWNER;
    const canAccessMyAgencyPricingV2 = isAgencyOwner;
    const canAccessMyDeliveries = isTransporter && activeRole === UserRole.TRANSPORTER;
    const canAccessMyRelayPoint = isRelayPointRep && activeRole === UserRole.RELAY_POINT_REPRESENTATIVE;
    const canManageAnnouncements = isAdmin;

    const renderItem = (
        condition: boolean,
        element: React.ReactNode,
        skeleton?: React.ReactNode,
    ) => {
        if (condition) {
            return element;
        }
        if (permissionsLoading) {
            return skeleton ?? (
                <li className="animate-pulse">
                    <div className="h-4 bg-base-200 rounded" />
                </li>
            );
        }
        return null;
    };

    return (
        <div className="w-64 h-full p-4 m-2 border-2 bg-base-100 rounded-2xl dark:border-gray-500 flex flex-col">
            <div className="flex items-center pl-3 flex-shrink-0">
                <Image
                    src="/04.png"
                    alt="LeBonPlan Logo"
                    width={180}
                    height={25}
                    loading='lazy'
                    className='p-2 mr-2 dark:hidden'
                />
                <Image
                    src="/05.png"
                    alt="LeBonPlan Logo"
                    width={180}
                    height={25}
                    loading='lazy'
                    className='p-2 mr-2 not-dark:hidden'
                />
            </div>
            <hr className='w-full mb-4 flex-shrink-0' />

            <nav className="overflow-y-auto flex-1 scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200">
                <ul className="menu bg-base-100 rounded-box w-full p-0">
                    {/* Dashboard - Admin only */}
                    {renderItem(
                        canSeeDashboard,
                        <li>
                            <Link
                                href={`/${locale}/dashboard`}
                                className={isActive('/dashboard') ? 'active' : ''}
                            >
                                <LayoutDashboard size={20} />
                                {translations.sidebar.dashboard}
                            </Link>
                        </li>,
                    )}

                    {/* === ADMINISTRATION SYSTÈME === */}
                    {renderItem(
                        canManageUsers || canManageRoles,
                        <li>
                            <details open>
                                <summary>
                                    <Settings size={20} />
                                    Administration Système
                                </summary>
                                <ul>
                                    {renderItem(
                                        isAdmin,
                                        <li>
                                            <Link
                                                href={`/${locale}/settings`}
                                                className={isActive('/settings') || isActive('/settings/payments') || isActive('/settings/logistics') ? 'active' : ''}
                                            >
                                                <Settings size={18} />
                                                Configuration Système
                                            </Link>
                                        </li>,
                                    )}
                                    {renderItem(
                                        canManagePricingCatalog,
                                        <li>
                                            <Link
                                                href={`/${locale}/pricing`}
                                                className={pathname === `/${locale}/pricing` ? 'active' : ''}
                                            >
                                                <DollarSign size={18} />
                                                {translations.sidebar.pricingCatalog}
                                            </Link>
                                        </li>,
                                    )}
                                    {renderItem(
                                        canManageUsers,
                                        <li>
                                            <Link
                                                href={`/${locale}/users`}
                                                className={isActive('/users') ? 'active' : ''}
                                            >
                                                <Users size={18} />
                                                {translations.sidebar.users}
                                            </Link>
                                        </li>,
                                    )}
                                    {renderItem(
                                        canManageRoles,
                                        <li>
                                            <Link
                                                href={`/${locale}/roles`}
                                                className={isActive('/roles') ? 'active' : ''}
                                            >
                                                <Shield size={18} />
                                                {translations.sidebar.roles}
                                            </Link>
                                        </li>,
                                    )}
                                </ul>
                            </details>
                        </li>,
                        <li className="animate-pulse">
                            <div className="h-4 bg-base-200 rounded w-2/3" />
                        </li>
                    )}

                    {/* === LOGISTIQUE GLOBALE (Admin) === */}
                    {renderItem(
                        canListAgencies || canListTransporters || canListRelayPoints || canListDeliveriesGlobal,
                        <li>
                            <details open>
                                <summary>
                                    <Truck size={20} />
                                    Logistique Globale
                                </summary>
                                <ul>
                                    {renderItem(
                                        canListAgencies,
                                        <li>
                                            <Link
                                                href={`/${locale}/agencies`}
                                                className={isActive('/agencies') ? 'active' : ''}
                                            >
                                                <Building2 size={18} />
                                                {translations.sidebar.agencies}
                                            </Link>
                                        </li>,
                                    )}
                                    {renderItem(
                                        canListTransporters,
                                        <li>
                                            <Link
                                                href={`/${locale}/transporters`}
                                                className={isActive('/transporters') ? 'active' : ''}
                                            >
                                                <Bike size={18} />
                                                Tous les Transporteurs
                                            </Link>
                                        </li>,
                                    )}
                                    {renderItem(
                                        canListRelayPoints,
                                        <li>
                                            <Link
                                                href={`/${locale}/relay-points`}
                                                className={isActive('/relay-points') ? 'active' : ''}
                                            >
                                                <MapPin size={18} />
                                                Tous les Points Relais
                                            </Link>
                                        </li>,
                                    )}
                                    {renderItem(
                                        canListDeliveriesGlobal,
                                        <li>
                                            <Link
                                                href={`/${locale}/deliveries`}
                                                className={isActive('/deliveries') ? 'active' : ''}
                                            >
                                                <Package size={18} />
                                                Toutes les Livraisons
                                            </Link>
                                        </li>,
                                    )}
                                </ul>
                            </details>
                        </li>,
                        <li className="animate-pulse">
                            <div className="h-4 bg-base-200 rounded w-3/4" />
                        </li>
                    )}

                    {/* === MON AGENCE (Agency Owner) === */}
                    {renderItem(
                        canAccessMyAgency,
                        <li>
                            <details open>
                                <summary>
                                    <Building2 size={20} />
                                    Mon Agence
                                </summary>
                                <ul>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-agency/profile`}
                                            className={isActive('/my-agency/profile') ? 'active' : ''}
                                        >
                                            <Settings size={18} />
                                            Profil de l&apos;Agence
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-agency/wallet`}
                                            className={isActive('/my-agency/wallet') ? 'active' : ''}
                                        >
                                            <CreditCard size={18} />
                                            Portefeuille & Retraits
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-agency/transporters`}
                                            className={isActive('/my-agency/transporters') ? 'active' : ''}
                                        >
                                            <Bike size={18} />
                                            Mes Transporteurs
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-agency/relay-points`}
                                            className={isActive('/my-agency/relay-points') ? 'active' : ''}
                                        >
                                            <MapPin size={18} />
                                            Mes Points Relais
                                        </Link>
                                    </li>
                                    {renderItem(
                                        canAccessMyAgencyPricingV2,
                                        <li>
                                            <Link
                                                href={`/${locale}/my-agency/pricing-v2`}
                                                className={isActive('/my-agency/pricing-v2') ? 'active' : ''}
                                            >
                                                <DollarSign size={18} />
                                                {translations.sidebar.myAgencyPricingV2}
                                            </Link>
                                        </li>,
                                    )}
                                </ul>
                            </details>
                        </li>,
                        <li className="animate-pulse">
                            <div className="h-4 bg-base-200 rounded w-1/2" />
                        </li>
                    )}

                    {/* === MES LIVRAISONS (Transporter) === */}
                    {renderItem(
                        canAccessMyDeliveries,
                        <li>
                            <details open>
                                <summary>
                                    <Truck size={20} />
                                    Mes Livraisons
                                </summary>
                                <ul>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-deliveries`}
                                            className={isActive('/my-deliveries') ? 'active' : ''}
                                        >
                                            <Package size={18} />
                                            Mes Livraisons
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-deliveries/wallet`}
                                            className={isActive('/my-deliveries/wallet') ? 'active' : ''}
                                        >
                                            <CreditCard size={18} />
                                            Portefeuille & Retraits
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/scan-qr`}
                                            className={isActive('/scan-qr') ? 'active' : ''}
                                        >
                                            <QrCode size={18} />
                                            Scanner un Colis
                                        </Link>
                                    </li>
                                </ul>
                            </details>
                        </li>,
                        <li className="animate-pulse">
                            <div className="h-4 bg-base-200 rounded w-1/2" />
                        </li>
                    )}

                    {/* === MON POINT RELAIS (Relay Point Rep) === */}
                    {renderItem(
                        canAccessMyRelayPoint,
                        <li>
                            <details open>
                                <summary>
                                    <MapPin size={20} />
                                    Mon Point Relais
                                </summary>
                                <ul>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-relay-point`}
                                            className={isActive('/my-relay-point') ? 'active' : ''}
                                        >
                                            <Package size={18} />
                                            Colis au Point Relais
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/my-relay-point/wallet`}
                                            className={isActive('/my-relay-point/wallet') ? 'active' : ''}
                                        >
                                            <CreditCard size={18} />
                                            Portefeuille & Retraits
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/scan-qr`}
                                            className={isActive('/scan-qr') ? 'active' : ''}
                                        >
                                            <QrCode size={18} />
                                            Scanner un Colis
                                        </Link>
                                    </li>
                                </ul>
                            </details>
                        </li>,
                        <li className="animate-pulse">
                            <div className="h-4 bg-base-200 rounded w-1/2" />
                        </li>
                    )}

                    {/* === COMMERCE (menu principal) : Annonces, Commandes, Paiements. Catégories accessible depuis la page Annonces === */}
                    {renderItem(
                        canManageAnnouncements,
                        <li>
                            <details open>
                                <summary>
                                    <ShoppingCart size={20} />
                                    {translations.sidebar.commerce}
                                </summary>
                                <ul>
                                    <li>
                                        <Link
                                            href={`/${locale}/announcements`}
                                            className={isActive('/announcements') ? 'active' : ''}
                                        >
                                            <Megaphone size={18} />
                                            {translations.sidebar.announcements}
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/commandes`}
                                            className={isActive('/commandes') ? 'active' : ''}
                                        >
                                            <ShoppingCart size={18} />
                                            {translations.sidebar.commandes}
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={`/${locale}/payments`}
                                            className={isActive('/payments') ? 'active' : ''}
                                        >
                                            <CreditCard size={18} />
                                            {translations.sidebar.payments}
                                        </Link>
                                    </li>
                                </ul>
                            </details>
                        </li>,
                        <li className="animate-pulse">
                            <div className="h-4 bg-base-200 rounded w-2/3" />
                        </li>
                    )}

                    {/* === PUBLICITÉS (Admin) === */}
                    {/* Commenté temporairement
                    {renderItem(
                        canManageAnnouncements,
                        <li>
                            <Link
                                href={`/${locale}/ads`}
                                className={isActive('/ads') ? 'active' : ''}
                            >
                                <LayoutPanelLeft size={20} />
                                {translations.sidebar.ads}
                            </Link>
                        </li>,
                        <li className="animate-pulse">
                            <div className="h-4 bg-base-200 rounded w-1/2" />
                        </li>
                    )}
                    */}
                </ul>
            </nav>
        </div>
    );
};
