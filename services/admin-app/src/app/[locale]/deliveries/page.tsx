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
import { Delivery, DeliveryStatus } from '@/models';

// Statuts réels supportés par le backend (définis dans deliveryStatusEnum)
const DELIVERY_STATUSES: DeliveryStatus[] = ['pending', 'in_progress', 'completed', 'failed', 'cancelled'];

const DeliveriesPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);

    // Filtres basés sur les statuts réels du backend (définis dans deliveryStatusEnum)
    // L'endpoint admin/deliveries supporte le paramètre 'status' pour filtrer
    const statusFilterOptions = [
        { key: 'all', label: t.deliveries.all },
        ...DELIVERY_STATUSES.map(status => {
            const labels: Record<DeliveryStatus, string> = {
                'pending': 'En attente',
                'in_progress': t.deliveries.inProgress,
                'completed': t.deliveries.delivered,
                'failed': 'Échouée',
                'cancelled': t.deliveries.canceled,
            };
            return {
                key: status,
                label: labels[status],
            };
        }),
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

    // Obtenir le badge de statut basé sur le statut de livraison (DeliveryStatus)
    const getStatusBadge = (status: DeliveryStatus | string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'pending': { className: 'badge-warning', label: 'En attente' },
            'in_progress': { className: 'badge-info', label: t.deliveries.inProgress },
            'completed': { className: 'badge-success', label: t.deliveries.delivered },
            'failed': { className: 'badge-error', label: 'Échouée' },
            'cancelled': { className: 'badge-error', label: t.deliveries.canceled },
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
            key: 'packageId',
            title: 'Package',
            render: (record) => (
                <a
                    href={`/${locale}/packages?id=${record.packageId}`}
                    className="link link-primary"
                >
                    {record.packageId.substring(0, 8)}...
                </a>
            ),
        },
        {
            key: 'status',
            title: t.deliveries.status,
            render: (record) => getStatusBadge(record.status),
        },
        {
            key: 'createdAt',
            title: 'Créée le',
            render: (record) => {
                const date = new Date(record.createdAt);
                return date.toLocaleDateString();
            },
        },
        {
            key: 'startedAt',
            title: 'Démarrée le',
            render: (record) => record.startedAt
                ? new Date(record.startedAt).toLocaleDateString()
                : '-',
        },
        {
            key: 'estimatedEnd',
            title: t.deliveries.eta,
            render: (record) => record.estimatedEnd
                ? new Date(record.estimatedEnd).toLocaleDateString()
                : '-',
        },
        {
            key: 'completedAt',
            title: 'Terminée le',
            render: (record) => record.completedAt
                ? new Date(record.completedAt).toLocaleDateString()
                : '-',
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
            <dialog id="view_delivery_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Détails de la livraison</h3>
                    </div>
                    {selectedDelivery && (
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                        <div className="py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.reference}</p>
                                    <p>{selectedDelivery.id}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Package ID</p>
                                    <a
                                        href={`/${locale}/packages?id=${selectedDelivery.packageId}`}
                                        className="link link-primary"
                                    >
                                        {selectedDelivery.packageId}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.deliveries.status}</p>
                                    <p>{getStatusBadge(selectedDelivery.status)}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Créée le</p>
                                    <p>{new Date(selectedDelivery.createdAt).toLocaleDateString()}</p>
                                </div>
                                {selectedDelivery.startedAt && (
                                    <div>
                                        <p className="text-sm font-semibold">Démarrée le</p>
                                        <p>{new Date(selectedDelivery.startedAt).toLocaleDateString()}</p>
                                    </div>
                                )}
                                {selectedDelivery.estimatedEnd && (
                                    <div>
                                        <p className="text-sm font-semibold">{t.deliveries.eta}</p>
                                        <p>{new Date(selectedDelivery.estimatedEnd).toLocaleDateString()}</p>
                                    </div>
                                )}
                                {selectedDelivery.completedAt && (
                                    <div>
                                        <p className="text-sm font-semibold">Terminée le</p>
                                        <p>{new Date(selectedDelivery.completedAt).toLocaleDateString()}</p>
                                    </div>
                                )}
                                <div>
                                    <p className="text-sm font-semibold">Mise à jour le</p>
                                    <p>{new Date(selectedDelivery.updatedAt).toLocaleDateString()}</p>
                                </div>
                            </div>

                            <div className="divider"></div>

                            <h4 className="font-semibold">Historique de la livraison</h4>
                            <ul className="steps steps-vertical">
                                <li className={`step ${['pending', 'in_progress', 'completed', 'failed', 'cancelled'].includes(selectedDelivery.status) ? 'step-primary' : ''}`}>
                                    Livraison créée
                                </li>
                                <li className={`step ${['in_progress', 'completed'].includes(selectedDelivery.status) ? 'step-primary' : ''}`}>
                                    En cours
                                </li>
                                <li className={`step ${['completed'].includes(selectedDelivery.status) ? 'step-primary' : ''}`}>
                                    Terminée
                                </li>
                                {selectedDelivery.status === 'failed' && (
                                    <li className="step step-error">Échouée</li>
                                )}
                                {selectedDelivery.status === 'cancelled' && (
                                    <li className="step step-error">Annulée</li>
                                )}
                            </ul>
                        </div>
                        </div>
                    )}
                    <div className="flex-none border-t border-base-300 px-6 py-4">
                        <form method="dialog">
                            <button type="button" className="btn">Fermer</button>
                        </form>
                    </div>
                </div>
            </dialog>

            {/* Modale d'édition du statut */}
            <dialog id="edit_delivery_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Modifier le statut de la livraison</h3>
                    </div>
                    {selectedDelivery && (
                        <form onSubmit={handleUpdateStatus} className="contents">
                            <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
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
                                    <option value="in_progress">{t.deliveries.inProgress}</option>
                                    <option value="completed">{t.deliveries.delivered}</option>
                                    <option value="failed">Échouée</option>
                                    <option value="cancelled">{t.deliveries.canceled}</option>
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
                                            const modal = document.getElementById('edit_delivery_modal') as HTMLDialogElement;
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

export default DeliveriesPage;