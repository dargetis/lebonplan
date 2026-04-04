// src/app/[locale]/dashboard/page.tsx
"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { useDashboardStats } from '@/hooks/useDashboardStats';

// Formater les montants en FCFA
const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-FR').format(value) + ' FCFA';
};

// Formater les nombres
const formatNumber = (value: number) => {
    return new Intl.NumberFormat('fr-FR').format(value);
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

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

const DashboardPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];
    const { data, loading, error } = useDashboardStats();

    // Préparer les données pour les graphiques
    const salesEvolutionData = data?.orders?.evolution.byMonth.map(item => ({
        name: item.month.split('-')[1] === '01' ? item.month.split('-')[0] : item.month.split('-')[1],
        value: item.revenue ? item.revenue / 100 : 0, // Convertir centimes en FCFA
    })) || [];

    const usersEvolutionData = data?.users?.evolution.byMonth.map(item => ({
        name: item.month.split('-')[1] === '01' ? item.month.split('-')[0] : item.month.split('-')[1],
        value: item.value || 0,
    })) || [];

    // Mapping des statuts en français
    const statusLabels: Record<string, string> = {
        'PENDING': 'En attente',
        'PAYMENT_REQUESTED': 'Paiement demandé',
        'PAYMENT_CONFIRMED': 'Paiement confirmé',
        'PARTIALLY_SHIPPED': 'Partiellement expédié',
        'PARTIALLY_DELIVERED': 'Partiellement livré',
        'FULLY_DELIVERED': 'Entièrement livré',
        'COMPLETED': 'Terminé',
        'CANCELLED': 'Annulé',
        'DISPUTED': 'En litige',
    };

    const ordersByStatusData = data?.orders?.distribution?.byStatus
        ? Object.entries(data.orders.distribution.byStatus)
            .filter(([_, value]) => value > 0) // Filtrer les statuts avec 0 commande
            .map(([name, value]) => ({
                name: statusLabels[name] || name, // Utiliser le label français ou le nom original
                value: Number(value),
            }))
        : [];

    // Debug: afficher les données dans la console
    React.useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('📊 Orders by status data:', {
                hasOrders: !!data?.orders,
                hasDistribution: !!data?.orders?.distribution,
                hasByStatus: !!data?.orders?.distribution?.byStatus,
                raw: data?.orders?.distribution?.byStatus,
                formatted: ordersByStatusData,
                totalOrders: data?.orders?.summary?.totalOrders,
            });
        }
    }, [data, ordersByStatusData]);

    const usersByRoleData = data?.users?.distribution.byRole
        ? Object.entries(data.users.distribution.byRole).map(([name, value]) => ({
            name,
            value,
        }))
        : [];

    if (loading) {
        return (
            <MainLayout translations={t}>
                <div className="flex items-center justify-center h-64">
                    <span className="loading loading-spinner loading-lg"></span>
                </div>
            </MainLayout>
        );
    }

    if (error) {
        return (
            <MainLayout translations={t}>
                <div className="alert alert-error">
                    <span>Erreur lors du chargement des statistiques: {error.message}</span>
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout translations={t}>
            <h1 className="mb-6 text-2xl font-bold">{t.dashboard.title}</h1>

            {/* Cartes de statistiques */}
            <div className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title={t.dashboard.sales}
                    value={data?.orders?.summary.totalRevenue
                        ? formatCurrency((data.orders.summary.totalRevenue as number) / 100)
                        : "0 FCFA"}
                />
                <StatCard
                    title={t.dashboard.adRevenue}
                    value={data?.announcements?.summary.totalRevenue
                        ? formatCurrency(data.announcements.summary.totalRevenue as number)
                        : "0 FCFA"}
                />
                <StatCard
                    title={t.dashboard.revenueEncaisse}
                    value={data?.payments?.summary.totalRevenueEncaisse
                        ? formatCurrency((data.payments.summary.totalRevenueEncaisse as number) / 100)
                        : "0 FCFA"}
                    className="bg-success/10"
                />
                <StatCard
                    title={t.dashboard.revenueEnAttente}
                    value={data?.payments?.summary.totalRevenueEnAttente
                        ? formatCurrency((data.payments.summary.totalRevenueEnAttente as number) / 100)
                        : "0 FCFA"}
                    className="bg-warning/10"
                />
            </div>

            {/* Deuxième ligne de cartes */}
            <div className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title={t.dashboard.users}
                    value={data?.users?.summary.totalUsers
                        ? formatNumber(data.users.summary.totalUsers as number) + " U"
                        : "0 U"}
                />
                <StatCard
                    title={t.dashboard.announcements}
                    value={data?.announcements?.summary.totalAnnouncements
                        ? formatNumber(data.announcements.summary.totalAnnouncements as number)
                        : "0"}
                />
                <StatCard
                    title="Paiements Confirmés"
                    value={data?.payments?.summary.completedPayments
                        ? formatNumber(data.payments.summary.completedPayments as number)
                        : "0"}
                />
                <StatCard
                    title="Taux de Réussite"
                    value={data?.payments?.summary.successRate
                        ? `${(data.payments.summary.successRate as number).toFixed(1)}%`
                        : "0%"}
                />
            </div>

            {/* Graphiques */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 mb-6">
                <div className="shadow-xl card bg-base-100">
                    <div className="card-body">
                        <h2 className="card-title">{t.dashboard.salesEvolution}</h2>
                        <p className="text-sm text-base-content/70 mb-4">Montant des ventes par mois (en FCFA)</p>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={salesEvolutionData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis
                                        dataKey="name"
                                        label={{ value: 'Mois', position: 'insideBottom', offset: -5 }}
                                    />
                                    <YAxis
                                        label={{ value: 'Montant (FCFA)', angle: -90, position: 'insideLeft' }}
                                        tickFormatter={(value) => formatNumber(value)}
                                    />
                                    <Tooltip
                                        formatter={(value: any) => formatCurrency(Number(value))}
                                        labelFormatter={(label) => `Mois: ${label}`}
                                    />
                                    <Bar dataKey="value" fill="#4F46E5" name="Revenus (FCFA)" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                <div className="shadow-xl card bg-base-100">
                    <div className="card-body">
                        <h2 className="card-title">{t.dashboard.usersEvolution}</h2>
                        <p className="text-sm text-base-content/70 mb-4">Nombre de nouveaux utilisateurs par mois</p>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={usersEvolutionData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis
                                        dataKey="name"
                                        label={{ value: 'Mois', position: 'insideBottom', offset: -5 }}
                                    />
                                    <YAxis
                                        label={{ value: 'Nombre d\'utilisateurs', angle: -90, position: 'insideLeft' }}
                                    />
                                    <Tooltip
                                        formatter={(value: any) => [`${formatNumber(Number(value))} utilisateurs`, 'Nouveaux utilisateurs']}
                                        labelFormatter={(label) => `Mois: ${label}`}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="value"
                                        stroke="#4F46E5"
                                        activeDot={{ r: 8 }}
                                        name="Nouveaux utilisateurs"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>

            {/* Graphiques supplémentaires */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="shadow-xl card bg-base-100">
                    <div className="card-body">
                        <h2 className="card-title">Répartition des commandes par statut</h2>
                        <p className="text-sm text-base-content/70 mb-4">Nombre de commandes selon leur statut</p>
                        {ordersByStatusData.length > 0 ? (
                            <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={ordersByStatusData}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, value, percent }) =>
                                                `${name}\n${formatNumber(value)} (${(percent * 100).toFixed(1)}%)`
                                            }
                                            outerRadius={80}
                                            fill="#8884d8"
                                            dataKey="value"
                                            nameKey="name"
                                        >
                                            {ordersByStatusData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            formatter={(value: any, name: any) => [
                                                `${formatNumber(Number(value))} commandes`,
                                                name
                                            ]}
                                        />
                                        <Legend
                                            formatter={(value, entry: any) =>
                                                `${value}: ${formatNumber(entry.payload.value)} commandes`
                                            }
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-72">
                                <div className="text-center">
                                    <p className="text-base-content/50">Aucune donnée disponible</p>
                                    <p className="text-sm text-base-content/40 mt-2">
                                        Les statistiques de commandes seront affichées ici une fois disponibles
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="shadow-xl card bg-base-100">
                    <div className="card-body">
                        <h2 className="card-title">Répartition des utilisateurs par rôle</h2>
                        <p className="text-sm text-base-content/70 mb-4">Nombre d'utilisateurs selon leur rôle</p>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={usersByRoleData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={({ name, value, percent }) =>
                                            `${name}\n${formatNumber(value)} (${(percent * 100).toFixed(1)}%)`
                                        }
                                        outerRadius={80}
                                        fill="#8884d8"
                                        dataKey="value"
                                        nameKey="name"
                                    >
                                        {usersByRoleData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value: any, name: any) => [
                                            `${formatNumber(Number(value))} utilisateurs`,
                                            name
                                        ]}
                                    />
                                    <Legend
                                        formatter={(value, entry: any) =>
                                            `${value}: ${formatNumber(entry.payload.value)} utilisateurs`
                                        }
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
};

export default DashboardPage;
