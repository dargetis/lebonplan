// Version à copier
// src/components/layout/sidebar.tsx
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Translation } from '@/utils/i18n/config.type';
import { currentLocale } from '@/utils/i18n/config.type';
import {
    LayoutDashboard,
    Users,
    Megaphone,
    Truck,
    ShoppingCart,
    LayoutPanelLeft,
    CreditCard,
    MapPin,
    Bike
} from 'lucide-react';
import Image from 'next/image';

interface NavItemProps {
    href: string;
    icon: React.ReactNode;
    label: string;
    active: boolean;
}

interface SidebarProps {
    translations: Translation;
}

// Composant représentant un élément de la barre de navigation
const NavItem: React.FC<NavItemProps> = ({ href, icon, label, active }) => {
    return (
        <Link
            href={href}
            className={`flex items-center p-3 mb-2 rounded-md transition-colors ${active
                ? 'bg-primary text-primary-content font-bold'
                : 'text-base-content hover:bg-primary/10'
                }`}
        >
            <div className="mr-3">{icon}</div>
            <span>{label}</span>
        </Link>
    );
};

// Barre de navigation latérale
export const Sidebar: React.FC<SidebarProps> = ({ translations }) => {
    const pathname = usePathname();

    // Liste des liens de navigation avec leurs icônes correspondantes
    const navItems = [
        {
            href: '/dashboard',
            icon: <LayoutDashboard size={20} />,
            label: translations.sidebar.dashboard
        },
        {
            href: '/announcements',
            icon: <Megaphone size={20} />,
            label: translations.sidebar.announcements
        },
        {
            href: '/depots',
            icon: <MapPin size={20} />,
            label: translations.sidebar.depots
        },
        {
            href: '/transporters',
            icon: <Bike size={20} />,
            label: translations.sidebar.transporters
        },
        {
            href: '/deliveries',
            icon: <Truck size={20} />,
            label: translations.sidebar.deliveries
        },
        {
            href: '/ads',
            icon: <LayoutPanelLeft size={20} />,
            label: translations.sidebar.ads
        },
        {
            href: '/transactions',
            icon: <ShoppingCart size={20} />,
            label: translations.sidebar.transactions
        },
        {
            href: '/payments',
            icon: <CreditCard size={20} />,
            label: translations.sidebar.payments
        },
        {
            href: '/users',
            icon: <Users size={20} />,
            label: translations.sidebar.users
        },
    ];

    return (
        <div className="w-64 h-full p-4 m-2 border-2 bg-base-100 rounded-2xl dark:border-gray-500">
            <div className="flex items-center pl-3">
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
            <hr className='w-full mb-4' />
            <nav>
                {navItems.map((item) => (
                    <NavItem
                        key={item.href}
                        href={`/${currentLocale}${item.href}`}
                        icon={item.icon}
                        label={item.label}
                        active={`${pathname}`.endsWith(item.href)}
                    />
                ))}
            </nav>
        </div>
    );
};