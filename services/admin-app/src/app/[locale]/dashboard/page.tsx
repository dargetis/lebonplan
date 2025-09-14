// src/app/[locale]/dashboard/page.tsx
"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Données fictives pour les graphiques
const salesData = [
    { name: 'Jan', value: 2400 },
    { name: 'Fev', value: 1398 },
    { name: 'Mar', value: 9800 },
    { name: 'Avr', value: 3908 },
    { name: 'Mai', value: 4800 },
    { name: 'Juin', value: 3800 },
    { name: 'Juil', value: 4300 },
    { name: 'Aout', value: 5300 },
    { name: 'Sep', value: 4500 },
    { name: 'Oct', value: 6300 },
    { name: 'Nov', value: 5400 },
    { name: 'Dec', value: 7800 },
];

const usersData = [
    { name: 'Jan', value: 200 },
    { name: 'Fev', value: 300 },
    { name: 'Mar', value: 320 },
    { name: 'Avr', value: 380 },
    { name: 'Mai', value: 400 },
    { name: 'Juin', value: 450 },
    { name: 'Juil', value: 520 },
    { name: 'Aout', value: 600 },
    { name: 'Sep', value: 700 },
    { name: 'Oct', value: 800 },
    { name: 'Nov', value: 870 },
    { name: 'Dec', value: 920 },
];

// Formater les montants en FCFA
const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-FR').format(value) + ' FCFA';
};

// Carte de statistique
interface StatCardProps {
    title: string;
    value: string;
    className?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, className = '' }) => {
    return (
        <div className={`stats card bg-base-100 shadow ${className}`}>
            <div className="stat">
                <div className="stat-title">{title}</div>
                <div className="stat-value">{value}</div>
            </div>
        </div>
    );
};

const DashboardPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    return (
        <MainLayout translations={t}>
            <h1 className="mb-6 text-2xl font-bold">{t.dashboard.title}</h1>

            {/* Cartes de statistiques */}
            <div className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title={t.dashboard.sales}
                    value="32M FCFA"
                />
                <StatCard
                    title={t.dashboard.adRevenue}
                    value="5M FCFA"
                />
                <StatCard
                    title={t.dashboard.users}
                    value="450 000 U"
                />
                <StatCard
                    title={t.dashboard.announcements}
                    value="130 000"
                />
            </div>

            {/* Graphiques */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="shadow-xl card bg-base-100">
                    <div className="card-body">
                        <h2 className="card-title">{t.dashboard.salesEvolution}</h2>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={salesData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                                    <Bar dataKey="value" fill="#4F46E5" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                <div className="shadow-xl card bg-base-100">
                    <div className="card-body">
                        <h2 className="card-title">{t.dashboard.usersEvolution}</h2>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={usersData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="value" stroke="#4F46E5" activeDot={{ r: 8 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
};

export default DashboardPage;