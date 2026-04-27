// Version à copier
// src/app/[locale]/ads/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { TabFilter } from '@/components/ui/tab-filter';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Plus, Eye, Edit, Trash2 } from 'lucide-react';

interface Ad {
    id: string;
    reference: string;
    type: string;
    createdAt: string;
    duration: string;
    amount: number;
    impressions: number;
    status: string;
}

const AdsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [adToDelete, setAdToDelete] = useState<Ad | null>(null);

    // Filtres basés sur le statut de la publicité
    const statusFilterOptions = [
        { key: 'all', label: t.common.all },
        { key: 'active', label: t.ads.inProgress },
        { key: 'finished', label: t.ads.finished },
        { key: 'suspended', label: t.ads.suspended },
    ];

    // Requête à l'API pour récupérer les publicités
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<Ad>({
        resource: "ads",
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

    // Obtenir le badge de statut basé sur le statut de la publicité
    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'active': { className: 'badge-success', label: t.ads.inProgress },
            'finished': { className: 'badge-info', label: t.ads.finished },
            'suspended': { className: 'badge-warning', label: t.ads.suspended },
            'pending': { className: 'badge-ghost', label: 'En attente' },
        };

        const { className, label } = statusMap[status] || statusMap.pending;

        return (
            <span className={`badge ${className}`}>
                {label}
            </span>
        );
    };

    // Définition des colonnes du tableau
    const columns: TableColumn<Ad>[] = [
        {
            key: 'reference',
            title: t.ads.reference,
            render: (record) => record.reference,
        },
        {
            key: 'type',
            title: t.ads.type,
            render: (record) => record.type,
        },
        {
            key: 'createdAt',
            title: t.ads.created,
            render: (record) => new Date(record.createdAt).toLocaleDateString(),
        },
        {
            key: 'duration',
            title: t.ads.duration,
            render: (record) => record.duration,
        },
        {
            key: 'amount',
            title: t.ads.amount,
            render: (record) => `${record.amount.toLocaleString()} FCFA`,
        },
        {
            key: 'impressions',
            title: t.ads.impressions,
            render: (record) => record.impressions.toLocaleString(),
        },
        {
            key: 'status',
            title: t.ads.status,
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
                        <Edit size={18} />
                    </button>
                    <button
                        className="btn btn-square btn-sm btn-ghost text-error"
                        onClick={() => handleDelete(record.id)}
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            ),
        },
    ];

    // Fonction de recherche
    const handleSearch = () => {
        console.log("Searching for:", searchText);
    };

    // Fonctions de gestion des publicités
    const handleAdd = () => {
        setSelectedAd(null);

        // Ouvrir la modale d'ajout
        const modal = document.getElementById('ad_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleView = (ad: Ad) => {
        setSelectedAd(ad);

        // Ouvrir la modale de visualisation
        const modal = document.getElementById('view_ad_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (ad: Ad) => {
        setSelectedAd(ad);

        // Ouvrir la modale d'édition
        const modal = document.getElementById('ad_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (id: string) => {
        const ad = (data?.data || []).find((item) => item.id === id) ?? null;
        setAdToDelete(ad);
    };

    const confirmDeleteAd = () => {
        if (!adToDelete) {
            return;
        }

        console.log("Deleting ad:", adToDelete.id);
        setAdToDelete(null);
        // Appel API pour supprimer la publicité
    };

    const handleSubmitAd = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const adData = {
            type: formData.get('type') as string,
            duration: formData.get('duration') as string,
            amount: parseFloat(formData.get('amount') as string),
            status: formData.get('status') as string,
        };

        if (selectedAd) {
            // Mise à jour d'une publicité existante
            console.log("Updating ad:", selectedAd.id, adData);
        } else {
            // Création d'une nouvelle publicité
            console.log("Creating new ad:", adData);
        }

        // Fermer la modale
        const modal = document.getElementById('ad_modal') as HTMLDialogElement;
        if (modal) modal.close();

        // Rafraîchir les données
        refetch();
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">{t.ads.title}</h1>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        {t.common.add}
                    </button>
                </div>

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

                {/* Tableau des publicités */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<Ad>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucune publicité trouvée"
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

            <ConfirmDialog
                open={!!adToDelete}
                title="Confirmer la suppression"
                message="Cette publicité sera supprimée. Cette action est destructive."
                confirmLabel="Supprimer la publicité"
                onCancel={() => setAdToDelete(null)}
                onConfirm={confirmDeleteAd}
            />

            {/* Modale de visualisation */}
            <dialog id="view_ad_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Détails de la publicité</h3>
                    </div>
                    {selectedAd && (
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                        <div className="py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold">{t.ads.reference}</p>
                                    <p>{selectedAd.reference}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.ads.type}</p>
                                    <p>{selectedAd.type}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.ads.created}</p>
                                    <p>{new Date(selectedAd.createdAt).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.ads.duration}</p>
                                    <p>{selectedAd.duration}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.ads.amount}</p>
                                    <p>{selectedAd.amount.toLocaleString()} FCFA</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.ads.impressions}</p>
                                    <p>{selectedAd.impressions.toLocaleString()}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.ads.status}</p>
                                    <p>{getStatusBadge(selectedAd.status)}</p>
                                </div>
                            </div>

                            <div className="divider"></div>

                            <h4 className="font-semibold">Statistiques</h4>
                            <div className="stats shadow w-full mt-2">
                                <div className="stat place-items-center">
                                    <div className="stat-title">Clics</div>
                                    <div className="stat-value">{Math.floor(selectedAd.impressions * 0.05).toLocaleString()}</div>
                                    <div className="stat-desc">5% de taux de clic</div>
                                </div>

                                <div className="stat place-items-center">
                                    <div className="stat-title">CTR</div>
                                    <div className="stat-value">5%</div>
                                    <div className="stat-desc">Taux moyen</div>
                                </div>

                                <div className="stat place-items-center">
                                    <div className="stat-title">Coût/Clic</div>
                                    <div className="stat-value">{(selectedAd.amount / Math.floor(selectedAd.impressions * 0.05)).toFixed(0)} FCFA</div>
                                </div>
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

            {/* Modale d'ajout/édition */}
            <dialog id="ad_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">
                            {selectedAd ? 'Modifier la publicité' : 'Ajouter une publicité'}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmitAd} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">{t.ads.type}</span>
                            </label>
                            <select
                                name="type"
                                className="select select-bordered"
                                defaultValue={selectedAd?.type || "BANNIÈRE"}
                                required
                            >
                                <option value="BANNIÈRE">BANNIÈRE</option>
                                <option value="MISE EN AVANT">MISE EN AVANT</option>
                                <option value="SPONSORISÉ">SPONSORISÉ</option>
                                <option value="PUB PREMIUM">PUB PREMIUM</option>
                            </select>
                        </div>

                        <div className="form-control mt-4">
                            <label className="label">
                                <span className="label-text">{t.ads.duration}</span>
                            </label>
                            <select
                                name="duration"
                                className="select select-bordered"
                                defaultValue={selectedAd?.duration || "1 semaine"}
                                required
                            >
                                <option value="1 semaine">1 semaine</option>
                                <option value="2 semaines">2 semaines</option>
                                <option value="1 mois">1 mois</option>
                                <option value="3 mois">3 mois</option>
                                <option value="6 mois">6 mois</option>
                            </select>
                        </div>

                        <div className="form-control mt-4">
                            <label className="label">
                                <span className="label-text">{t.ads.amount}</span>
                            </label>
                            <input
                                type="number"
                                name="amount"
                                className="input input-bordered"
                                defaultValue={selectedAd?.amount || 35000}
                                min={5000}
                                required
                            />
                        </div>

                        <div className="form-control mt-4">
                            <label className="label">
                                <span className="label-text">{t.ads.status}</span>
                            </label>
                            <select
                                name="status"
                                className="select select-bordered"
                                defaultValue={selectedAd?.status || "active"}
                                required
                            >
                                <option value="active">{t.ads.inProgress}</option>
                                <option value="finished">{t.ads.finished}</option>
                                <option value="suspended">{t.ads.suspended}</option>
                                <option value="pending">En attente</option>
                            </select>
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {selectedAd ? t.common.save : t.common.add}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('ad_modal') as HTMLDialogElement;
                                        if (modal) modal.close();
                                    }}
                                >
                                    {t.common.cancel}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default AdsPage;
