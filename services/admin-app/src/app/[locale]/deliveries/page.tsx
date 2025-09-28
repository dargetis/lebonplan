// Version à copier
// src/app/[locale]/deliveries/page.tsx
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
import { Eye, Edit, FileEdit } from 'lucide-react';
import { currentLocale } from '@/utils/i18n/config.type';

interface Delivery {
    id: string;
    transactionId: string;
    transactionRef: string;
    dropPoint: string;
    transporter: string;
    status: string;
    shipDate: string;
    estimatedArrival: string;
}

const DeliveriesPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);

    // Filtres basés sur le statut de livraison
    const statusFilterOptions = [
        { key: 'all', label: t.deliveries.all },
        { key: 'in_transit', label: t.deliveries.inProgress },
        { key: 'delivered', label: t.deliveries.delivered },
        { key: 'returned', label: t.deliveries.returned },
        { key: 'canceled', label: t.deliveries.canceled },
    ];

    // Requête à l'API pour récupérer les livraisons
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<Delivery>({
        resource: "deliveries",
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

    // Obtenir le badge de statut basé sur le statut de livraison
    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'pending': { className: 'badge-warning', label: 'En attente' },
            'in_transit': { className: 'badge-info', label: t.deliveries.inProgress },
            'delivered': { className: 'badge-success', label: t.deliveries.delivered },
            'returned': { className: 'badge-secondary', label: t.deliveries.returned },
            'canceled': { className: 'badge-error', label: t.deliveries.canceled },
        };

        const { className, label } = statusMap[status] || statusMap.pending;

        return (
            <span className={`badge ${className}`}>
                {label}
            </span>
        );
    };

    // Définition des colonnes du tableau
    const columns: TableColumn<Delivery>[] = [
        {
            key: 'id',
            title: t.deliveries.reference,
            render: (record) => record.id,
        },
        {
            key: 'transactionRef',
            title: t.deliveries.transaction,
            render: (record) => (
                <a
                    href={`/${currentLocale}/transactions?id=${record.transactionId}`}
                    className="link link-primary"
                >
                    {record.transactionRef}
                </a>
            ),
        },
        {
            key: 'dropPoint',
            title: t.deliveries.dropPoint,
            render: (record) => record.dropPoint,
        },
        {
            key: 'transporter',
            title: t.deliveries.transporter,
            render: (record) => record.transporter,
        },
        {
            key: 'shipDate',
            title: t.deliveries.shipped,
            render: (record) => new Date(record.shipDate).toLocaleDateString(),
        },
        {
            key: 'estimatedArrival',
            title: t.deliveries.eta,
            render: (record) => new Date(record.estimatedArrival).toLocaleDateString(),
        },
        {
            key: 'status',
            title: t.deliveries.status,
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
                </div>
            ),
        },
    ];

    // Fonction de recherche
    const handleSearch = () => {
        console.log("Searching for:", searchText);
    };

    // Fonctions de gestion des livraisons
    const handleView = (delivery: Delivery) => {
        setSelectedDelivery(delivery);

        // Ouvrir la modale de vue
        const modal = document.getElementById('view_delivery_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (delivery: Delivery) => {
        setSelectedDelivery(delivery);

        // Ouvrir la modale d'édition
        const modal = document.getElementById('edit_delivery_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleUpdateStatus = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const newStatus = formData.get('status') as string;

        if (selectedDelivery && newStatus) {
            console.log(`Updating delivery ${selectedDelivery.id} status to: ${newStatus}`);
            // Ici, appel API pour mettre à jour le statut

            // Fermer la modale
            const modal = document.getElementById('edit_delivery_modal') as HTMLDialogElement;
            if (modal) modal.close();

            // Rafraîchir les données
            refetch();
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <h1 className="text-2xl font-bold">{t.deliveries.title}</h1>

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

                {/* Tableau des livraisons */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<Delivery>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucune livraison trouvée"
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
            <dialog id="view_delivery_modal" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg">Détails de la livraison</h3>
                    {selectedDelivery && (
                        <div className="py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.reference}</p>
                                    <p>{selectedDelivery.id}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.transaction}</p>
                                    <p>{selectedDelivery.transactionRef}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.dropPoint}</p>
                                    <p>{selectedDelivery.dropPoint}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.transporter}</p>
                                    <p>{selectedDelivery.transporter}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.shipped}</p>
                                    <p>{new Date(selectedDelivery.shipDate).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.eta}</p>
                                    <p>{new Date(selectedDelivery.estimatedArrival).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.status}</p>
                                    <p>{getStatusBadge(selectedDelivery.status)}</p>
                                </div>
                            </div>

                            <div className="divider"></div>

                            <h4 className="font-semibold">Historique de la livraison</h4>
                            <ul className="steps steps-vertical">
                                <li className="step step-primary">Commande créée</li>
                                <li className={`step ${['in_transit', 'delivered', 'returned'].includes(selectedDelivery.status) ? 'step-primary' : ''}`}>
                                    En cours de livraison
                                </li>
                                <li className={`step ${['delivered', 'returned'].includes(selectedDelivery.status) ? 'step-primary' : ''}`}>
                                    {selectedDelivery.status === 'returned' ? 'Retournée' : 'Livrée'}
                                </li>
                                {selectedDelivery.status === 'canceled' && (
                                    <li className="step step-error">Annulée</li>
                                )}
                            </ul>
                        </div>
                    )}
                    <div className="modal-action">
                        <form method="dialog">
                            <button className="btn">Fermer</button>
                        </form>
                    </div>
                </div>
            </dialog>

            {/* Modale d'édition du statut */}
            <dialog id="edit_delivery_modal" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg">Modifier le statut de la livraison</h3>
                    {selectedDelivery && (
                        <form onSubmit={handleUpdateStatus} className="py-4">
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Statut actuel</span>
                                </label>
                                <div>{getStatusBadge(selectedDelivery.status)}</div>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text">Nouveau statut</span>
                                </label>
                                <select
                                    name="status"
                                    className="select select-bordered"
                                    defaultValue={selectedDelivery.status}
                                >
                                    <option value="pending">En attente</option>
                                    <option value="in_transit">{t.deliveries.inProgress}</option>
                                    <option value="delivered">{t.deliveries.delivered}</option>
                                    <option value="returned">{t.deliveries.returned}</option>
                                    <option value="canceled">{t.deliveries.canceled}</option>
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

                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {t.common.save}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('edit_delivery_modal') as HTMLDialogElement;
                                        if (modal) modal.close();
                                    }}
                                >
                                    {t.common.cancel}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </dialog>
        </MainLayout>
    );
};

export default DeliveriesPage;