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
import { Eye, FileEdit, ExternalLink } from 'lucide-react';
import { OrderSummaryResponse, OrderStatus } from '@/models';

const CommandesPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedOrder, setSelectedOrder] = useState<OrderSummaryResponse | null>(null);

    // Filtres basés sur le statut de commande (correspondant aux statuts Order)
    const statusFilterOptions = [
        { key: 'all', label: t.commandes.all },
        { key: 'PENDING', label: 'En attente' },
        { key: 'PAYMENT_REQUESTED', label: 'Paiement demandé' },
        { key: 'PAYMENT_CONFIRMED', label: 'Paiement confirmé' },
        { key: 'COMPLETED', label: t.commandes.completed },
        { key: 'CANCELLED', label: t.commandes.canceled },
    ];

    // Requête à l'API pour récupérer les commandes
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<OrderSummaryResponse>({
        resource: "commandes",
        pagination: {
            currentPage: page,
            pageSize,
        },
        filters: activeFilter !== 'all' ? [
            {
                field: 'status',
                operator: 'eq',
                value: activeFilter,
            }
        ] : [],
    });

    // Rafraîchir les données lors du changement de filtre
    useEffect(() => {
        refetch();
    }, [activeFilter, refetch]);

    // Obtenir le badge de statut basé sur le statut de commande (OrderStatus)
    const getStatusBadge = (status: OrderStatus | string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'PENDING': { className: 'badge-warning', label: 'En attente' },
            'PAYMENT_REQUESTED': { className: 'badge-info', label: 'Paiement demandé' },
            'PAYMENT_CONFIRMED': { className: 'badge-primary', label: 'Paiement confirmé' },
            'COMPLETED': { className: 'badge-success', label: t.commandes.completed },
            'CANCELLED': { className: 'badge-error', label: t.commandes.canceled },
        };

        const { className, label } = statusMap[status] || statusMap.PENDING;

        return (
            <span className={`badge ${className}`}>
                {label}
            </span>
        );
    };

    // Définition des colonnes du tableau
    const columns: TableColumn<OrderSummaryResponse>[] = [
        {
            key: 'orderId',
            title: t.commandes.reference,
            render: (record) => record.orderId,
        },
        {
            key: 'buyerId',
            title: t.commandes.buyer,
            render: (record) => (
                <a
                    href={`/${locale}/users?id=${record.buyerId || ''}`}
                    className="link"
                >
                    {record.buyerId || 'N/A'}
                </a>
            ),
        },
        {
            key: 'uniqueSellers',
            title: 'Vendeurs',
            render: (record) => (
                <div className="text-sm">
                    {record.uniqueSellers?.length || 0} vendeur(s)
                    {record.uniqueSellers && record.uniqueSellers.length > 0 && (
                        <div className="text-xs text-gray-500">
                            {record.uniqueSellers.slice(0, 2).map((sellerId, idx) => (
                                <a
                                    key={idx}
                                    href={`/${locale}/users?id=${sellerId}`}
                                    className="link link-primary mr-2"
                                >
                                    {sellerId.substring(0, 8)}...
                                </a>
                            ))}
                            {record.uniqueSellers.length > 2 && ` +${record.uniqueSellers.length - 2}`}
                        </div>
                    )}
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
                    <button
                        className="btn btn-square btn-sm btn-ghost"
                        onClick={() => handleView(record)}
                    >
                        <Eye size={18} />
                    </button>
                    <button
                        className="btn btn-square btn-sm btn-ghost"
                        onClick={() => handleEdit(record)}
                    >
                        <FileEdit size={18} />
                    </button>
                    <a
                        href={`/${locale}/deliveries?orderId=${record.orderId}`}
                        className="btn btn-square btn-sm btn-ghost"
                    >
                        <ExternalLink size={18} />
                    </a>
                </div>
            ),
        },
    ];

    // Fonction de recherche
    const handleSearch = () => {
        console.log("Searching for:", searchText);
    };

    // Fonctions de gestion des commandes
    const handleView = (order: OrderSummaryResponse) => {
        setSelectedOrder(order);

        // Ouvrir la modale de vue
        const modal = document.getElementById('view_commande_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (order: OrderSummaryResponse) => {
        setSelectedOrder(order);

        // Ouvrir la modale d'édition
        const modal = document.getElementById('edit_commande_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleUpdateStatus = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const newStatus = formData.get('status') as string;

        if (selectedOrder && newStatus) {
            console.log(`Updating commande ${selectedOrder.orderId} status to: ${newStatus}`);
            // Ici, appel API pour mettre à jour le statut

            // Fermer la modale
            const modal = document.getElementById('edit_commande_modal') as HTMLDialogElement;
            if (modal) modal.close();

            // Rafraîchir les données
            refetch();
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <h1 className="text-2xl font-bold">{t.commandes.title}</h1>

                {/* Filtres et recherche */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <TabFilter
                        options={statusFilterOptions}
                        value={activeFilter}
                        onChange={setActiveFilter}
                    />
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={handleSearch}
                        placeholder={t.common.search}
                        className="md:justify-self-end"
                    />
                </div>

                {/* Tableau des commandes */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<OrderSummaryResponse>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="orderId"
                            emptyText="Aucune commande trouvée"
                        />

                        {/* Pagination */}
                        <div className="p-4">
                            <Pagination
                                current={page}
                                total={data?.total || 0}
                                pageSize={pageSize}
                                onChange={setPage}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Modale de visualisation */}
            <dialog id="view_commande_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Détails de la commande</h3>
                    </div>
                    {selectedOrder && (
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                        <div className="py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold">{t.commandes.reference}</p>
                                    <p>{selectedOrder.orderId}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Vendeurs</p>
                                    <p>{selectedOrder.uniqueSellers?.length || 0} vendeur(s)</p>
                                    {selectedOrder.uniqueSellers && selectedOrder.uniqueSellers.length > 0 && (
                                        <div className="text-xs text-gray-500 mt-1">
                                            {selectedOrder.uniqueSellers.map((sellerId, idx) => (
                                                <a
                                                    key={idx}
                                                    href={`/${locale}/users?id=${sellerId}`}
                                                    className="link link-primary mr-2"
                                                >
                                                    {sellerId.substring(0, 8)}...
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Articles</p>
                                    <p>{selectedOrder.totalItems || 0}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.amount}</p>
                                    <p>{selectedOrder.totalAmountInFCFA.toLocaleString()} FCFA</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.commandes.started}</p>
                                    <p>{
                                        (() => {
                                            const date = selectedOrder.createdAt instanceof Date
                                                ? selectedOrder.createdAt
                                                : new Date(selectedOrder.createdAt);
                                            return date.toLocaleDateString();
                                        })()
                                    }</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.commandes.status}</p>
                                    <p>{getStatusBadge(selectedOrder.status)}</p>
                                </div>
                            </div>

                            <div className="divider"></div>

                            <h4 className="font-semibold">Suivi de la commande</h4>
                            <ul className="steps steps-vertical">
                                <li className={`step ${['PENDING', 'PAYMENT_REQUESTED', 'PAYMENT_CONFIRMED', 'COMPLETED'].includes(selectedOrder.status) ? 'step-primary' : ''}`}>
                                    Commande créée
                                </li>
                                <li className={`step ${['PAYMENT_REQUESTED', 'PAYMENT_CONFIRMED', 'COMPLETED'].includes(selectedOrder.status) ? 'step-primary' : ''}`}>
                                    Paiement demandé
                                </li>
                                <li className={`step ${['PAYMENT_CONFIRMED', 'COMPLETED'].includes(selectedOrder.status) ? 'step-primary' : ''}`}>
                                    Paiement confirmé
                                </li>
                                <li className={`step ${['COMPLETED'].includes(selectedOrder.status) ? 'step-primary' : ''}`}>
                                    Commande terminée
                                </li>
                                {selectedOrder.status === 'CANCELLED' && (
                                    <li className="step step-error">Commande annulée</li>
                                )}
                            </ul>

                            <div className="flex justify-between mt-4">
                                <a
                                    href={`/${locale}/payments?orderId=${selectedOrder.orderId}`}
                                    className="btn btn-sm btn-outline"
                                >
                                    Voir les paiements
                                </a>
                                <a
                                    href={`/${locale}/deliveries?orderId=${selectedOrder.orderId}`}
                                    className="btn btn-sm btn-outline"
                                >
                                    Voir les livraisons
                                </a>
                            </div>
                        </div>
                        </div>
                    )}
                    <div className="flex-none border-t border-base-300 px-6 py-4">
                        <form method="dialog">
                            <button type="button" className="btn">{t.common.cancel}</button>
                        </form>
                    </div>
                </div>
            </dialog>

            {/* Modale d'édition du statut */}
            <dialog id="edit_commande_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Modifier le statut de la commande</h3>
                    </div>
                    {selectedOrder && (
                        <form onSubmit={handleUpdateStatus} className="contents">
                            <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Statut actuel</span>
                                </label>
                                <div>{getStatusBadge(selectedOrder.status)}</div>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text">Nouveau statut</span>
                                </label>
                                <select
                                    name="status"
                                    className="select select-bordered"
                                    defaultValue={selectedOrder.status}
                                >
                                    <option value="PENDING">En attente</option>
                                    <option value="PAYMENT_REQUESTED">Paiement demandé</option>
                                    <option value="PAYMENT_CONFIRMED">Paiement confirmé</option>
                                    <option value="COMPLETED">{t.commandes.completed}</option>
                                    <option value="CANCELLED">{t.commandes.canceled}</option>
                                </select>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text">Commentaire (optionnel)</span>
                                </label>
                                <textarea
                                    name="comment"
                                    className="textarea textarea-bordered"
                                    placeholder="Commentaire sur le changement de statut"
                                ></textarea>
                            </div>
                            </div>

                            <div className="flex-none border-t border-base-300 px-6 py-4">
                                <div className="modal-action">
                                    <button type="submit" className="btn btn-primary">
                                        {t.common.save}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ghost"
                                        onClick={() => {
                                            const modal = document.getElementById('edit_commande_modal') as HTMLDialogElement;
                                            if (modal) modal.close();
                                        }}
                                    >
                                        {t.common.cancel}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </dialog>
        </MainLayout>
    );
};

export default CommandesPage;
