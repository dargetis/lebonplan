// Version à copier
// src/app/[locale]/commandes/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { TabFilter } from '@/components/ui/tab-filter';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Eye, ExternalLink } from 'lucide-react';
import { OrderSummaryResponse, OrderStatus } from '@/models';

const CommandesPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);

    const statusFilterOptions = [
        { key: 'all', label: t.commandes.all },
        { key: 'PENDING', label: 'En attente' },
        { key: 'PAYMENT_REQUESTED', label: 'Paiement demandé' },
        { key: 'PAYMENT_CONFIRMED', label: 'Paiement confirmé' },
        { key: 'COMPLETED', label: t.commandes.completed },
        { key: 'CANCELLED', label: t.commandes.canceled },
    ];

    const { result: data, query: { isLoading, refetch } } = useList<OrderSummaryResponse>({
        resource: "commandes",
        pagination: { currentPage: page, pageSize },
        filters: activeFilter !== 'all' ? [{ field: 'status', operator: 'eq', value: activeFilter }] : [],
    });

    useEffect(() => { refetch(); }, [activeFilter, refetch]);

    const getStatusBadge = (status: OrderStatus | string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'PENDING': { className: 'badge-warning', label: 'En attente' },
            'PAYMENT_REQUESTED': { className: 'badge-info', label: 'Paiement demandé' },
            'PAYMENT_CONFIRMED': { className: 'badge-primary', label: 'Paiement confirmé' },
            'COMPLETED': { className: 'badge-success', label: t.commandes.completed },
            'CANCELLED': { className: 'badge-error', label: t.commandes.canceled },
        };
        const { className, label } = statusMap[status] || statusMap.PENDING;
        return <span className={`badge ${className}`}>{label}</span>;
    };

    const columns: TableColumn<OrderSummaryResponse>[] = [
        {
            key: 'orderId',
            title: t.commandes.reference,
            render: (record) => (
                <span className="font-mono text-sm">{record.orderId}</span>
            ),
        },
        {
            key: 'buyerId',
            title: t.commandes.buyer,
            render: (record) => (
                <a href={`/${locale}/users?id=${record.buyerId || ''}`} className="link text-sm">
                    {record.buyerId ? `${record.buyerId.substring(0, 10)}...` : 'N/A'}
                </a>
            ),
        },
        {
            key: 'uniqueSellers',
            title: 'Vendeurs',
            render: (record) => (
                <div className="text-sm">
                    <span className="badge badge-ghost badge-sm">{record.uniqueSellers?.length || 0}</span>
                </div>
            ),
        },
        {
            key: 'totalItems',
            title: 'Articles',
            render: (record) => record.totalItems || 0,
        },
        {
            key: 'totalAmountInFCFA',
            title: t.payments.amount,
            render: (record) => `${record.totalAmountInFCFA.toLocaleString()} FCFA`,
        },
        {
            key: 'createdAt',
            title: t.commandes.started,
            render: (record) => {
                const date = record.createdAt instanceof Date ? record.createdAt : new Date(record.createdAt);
                return date.toLocaleDateString();
            },
        },
        {
            key: 'status',
            title: t.commandes.status,
            render: (record) => getStatusBadge(record.status),
        },
        {
            key: 'actions',
            title: '',
            render: (record) => (
                <div className="flex justify-end space-x-2">
                    <a href={`/${locale}/commandes/detail?id=${record.orderId}`} className="btn btn-square btn-sm btn-ghost">
                        <Eye size={18} />
                    </a>
                    <a href={`/${locale}/deliveries?orderId=${record.orderId}`} className="btn btn-square btn-sm btn-ghost">
                        <ExternalLink size={18} />
                    </a>
                </div>
            ),
        },
    ];

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{t.commandes.title}</h1>
                        <p className="text-sm text-gray-600 mt-1">Gérer toutes les commandes de la plateforme</p>
                    </div>
                </div>

                {/* Filtres et recherche */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <TabFilter options={statusFilterOptions} value={activeFilter} onChange={setActiveFilter} />
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={() => {}}
                        placeholder={t.common.search}
                        className="md:justify-self-end"
                    />
                </div>

                {/* Tableau */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<OrderSummaryResponse>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="orderId"
                            emptyText="Aucune commande trouvée"
                        />
                        <div className="p-4">
                            <Pagination current={page} total={data?.total || 0} pageSize={pageSize} onChange={setPage} />
                        </div>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
};

export default CommandesPage;
