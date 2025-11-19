"use client";

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useList, useCreate, useUpdate, useDelete } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { Edit, Trash2, Plus, DollarSign } from 'lucide-react';
import { RelayPoint } from '@/models';

interface AgencyPricing {
    id: string;
    transporterId: string;
    fromRelayPointId: string;
    toRelayPointId: string;
    pricePerKgFCFA: number;
    maxWeightKg: number;
    estimatedDays: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

const AgencyPricingsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedPricing, setSelectedPricing] = useState<AgencyPricing | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [fromRelayPointId, setFromRelayPointId] = useState<string>('');
    const [toRelayPointId, setToRelayPointId] = useState<string>('');

    // Hooks Refine
    const { result, query } = useList<AgencyPricing>({
        resource: "agency-pricings",
        pagination: {
            currentPage: page,
            pageSize,
            mode: "server",
        },
    });

    const pricings = result.data ?? [];
    const total = result.total;
    const isLoading = query.isLoading;
    const refetch = query.refetch;

    const { mutate: createPricing } = useCreate();
    const { mutate: updatePricing } = useUpdate();
    const { mutate: deletePricing } = useDelete();

    // Colonnes du tableau
    const columns: TableColumn<AgencyPricing>[] = [
        {
            key: 'route',
            title: t.agencyPricings?.route || 'Itinéraire',
            render: (record) => (
                <div className="font-semibold">
                    <div className="text-xs text-gray-500">De: {record.fromRelayPointId.substring(0, 8)}...</div>
                    <div className="text-xs text-gray-500">À: {record.toRelayPointId.substring(0, 8)}...</div>
                </div>
            ),
        },
        {
            key: 'transporter',
            title: t.agencyPricings?.transporter || 'Transporteur',
            render: (record) => (
                <div className="text-sm">
                    {record.transporterId.substring(0, 8)}...
                </div>
            ),
        },
        {
            key: 'pricePerKg',
            title: t.agencyPricings?.pricePerKg || 'Prix / Kg',
            render: (record) => (
                <div className="flex items-center gap-1">
                    <DollarSign size={14} className="text-success" />
                    <span className="font-semibold">{record.pricePerKgFCFA} FCFA</span>
                </div>
            ),
        },
        {
            key: 'maxWeight',
            title: t.agencyPricings?.maxWeight || 'Poids Max',
            render: (record) => (
                <span className="badge badge-neutral">{record.maxWeightKg} kg</span>
            ),
        },
        {
            key: 'estimatedDays',
            title: t.agencyPricings?.estimatedDays || 'Durée',
            render: (record) => (
                <span className="badge badge-info">{record.estimatedDays} jour(s)</span>
            ),
        },
        {
            key: 'status',
            title: t.agencyPricings?.status || 'Statut',
            render: (record) => (
                <span className={`badge ${record.isActive ? 'badge-success' : 'badge-error'}`}>
                    {record.isActive ? (t.agencyPricings?.active || 'Actif') : (t.agencyPricings?.inactive || 'Inactif')}
                </span>
            ),
        },
        {
            key: 'actions',
            title: '',
            render: (record) => (
                <div className="flex justify-end space-x-2">
                    <button
                        className="btn btn-square btn-sm btn-ghost"
                        onClick={() => handleEdit(record)}
                    >
                        <Edit size={18} />
                    </button>
                    <button
                        className="btn btn-square btn-sm btn-ghost text-error"
                        onClick={() => handleDelete(record)}
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            ),
        },
    ];

    // Handlers
    const handleAdd = () => {
        setSelectedPricing(null);
        setFromRelayPointId('');
        setToRelayPointId('');
        setIsModalOpen(true);
        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (pricing: AgencyPricing) => {
        setSelectedPricing(pricing);
        setFromRelayPointId(pricing.fromRelayPointId);
        setToRelayPointId(pricing.toRelayPointId);
        setIsModalOpen(true);
        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (pricing: AgencyPricing) => {
        if (window.confirm(`Êtes-vous sûr de vouloir supprimer ce tarif ?`)) {
            deletePricing(
                {
                    resource: "agency-pricings",
                    id: pricing.id,
                },
                {
                    onSuccess: () => {
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la suppression:', error);
                        alert('Erreur lors de la suppression du tarif');
                    },
                }
            );
        }
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const pricingData = {
            transporterId: formData.get('transporterId') as string,
            fromRelayPointId: fromRelayPointId,
            toRelayPointId: toRelayPointId,
            pricePerKgFCFA: Number(formData.get('pricePerKgFCFA')),
            maxWeightKg: Number(formData.get('maxWeightKg')),
            estimatedDays: Number(formData.get('estimatedDays')),
            isActive: formData.get('isActive') === 'on',
        };

        if (selectedPricing) {
            // Mise à jour
            updatePricing(
                {
                    resource: "agency-pricings",
                    id: selectedPricing.id,
                    values: pricingData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la mise à jour:', error);
                        alert('Erreur lors de la mise à jour du tarif');
                    },
                }
            );
        } else {
            // Création
            createPricing(
                {
                    resource: "agency-pricings",
                    values: pricingData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la création:', error);
                        alert('Erreur lors de la création du tarif');
                    },
                }
            );
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{t.agencyPricings?.title || 'Gestion des Tarifs Inter-ville'}</h1>
                        <p className="text-sm text-gray-600 mt-1">
                            Gérez les tarifs de transport entre les villes
                        </p>
                    </div>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        {t.common?.add || 'Ajouter'}
                    </button>
                </div>

                {/* Tableau des tarifs */}
                <div className="shadow-xl card bg-base-100">
                    <div className="p-0 card-body">
                        <Table<AgencyPricing>
                            columns={columns}
                            data={pricings}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun tarif trouvé"
                        />

                        {/* Pagination */}
                        <div className="p-4">
                            <Pagination
                                current={page}
                                total={total || 0}
                                pageSize={pageSize}
                                onChange={setPage}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal CRUD Pricing */}
            <dialog id="pricing_modal" className="modal">
                <div className="modal-box max-w-2xl">
                    <h3 className="text-lg font-bold">
                        {selectedPricing ? 'Modifier le tarif' : 'Ajouter un tarif'}
                    </h3>
                    <form onSubmit={handleSubmit} className="mt-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">ID Transporteur *</span>
                                </label>
                                <input
                                    type="text"
                                    name="transporterId"
                                    defaultValue={selectedPricing?.transporterId || ''}
                                    className="input input-bordered w-full"
                                    placeholder="UUID du transporteur"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Prix par kg (FCFA) *</span>
                                </label>
                                <input
                                    type="number"
                                    name="pricePerKgFCFA"
                                    defaultValue={selectedPricing?.pricePerKgFCFA || ''}
                                    className="input input-bordered w-full"
                                    placeholder="Ex: 1000"
                                    min="0"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Point de départ *</span>
                                </label>
                                <ResourceSearchSelect<RelayPoint>
                                    resource="relay-points"
                                    value={fromRelayPointId}
                                    onChange={(value) => setFromRelayPointId(value || '')}
                                    placeholder="Sélectionner un point relais..."
                                    formatOption={(rp) => `${rp.name} (${rp.city})`}
                                    formatSelected={(rp) => rp.name}
                                    minSearchChars={2}
                                    localFilter={true}
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Point d'arrivée *</span>
                                </label>
                                <ResourceSearchSelect<RelayPoint>
                                    resource="relay-points"
                                    value={toRelayPointId}
                                    onChange={(value) => setToRelayPointId(value || '')}
                                    placeholder="Sélectionner un point relais..."
                                    formatOption={(rp) => `${rp.name} (${rp.city})`}
                                    formatSelected={(rp) => rp.name}
                                    minSearchChars={2}
                                    localFilter={true}
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Poids maximum (kg) *</span>
                                </label>
                                <input
                                    type="number"
                                    name="maxWeightKg"
                                    defaultValue={selectedPricing?.maxWeightKg || ''}
                                    className="input input-bordered w-full"
                                    placeholder="Ex: 50"
                                    min="0"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Durée estimée (jours) *</span>
                                </label>
                                <input
                                    type="number"
                                    name="estimatedDays"
                                    defaultValue={selectedPricing?.estimatedDays || ''}
                                    className="input input-bordered w-full"
                                    placeholder="Ex: 2"
                                    min="0"
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-control w-full mt-4">
                            <label className="cursor-pointer label justify-start gap-4">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    defaultChecked={selectedPricing?.isActive ?? true}
                                    className="checkbox checkbox-primary"
                                />
                                <span className="label-text">Tarif actif</span>
                            </label>
                        </div>

                        <div className="modal-action">
                            <button type="submit" className="btn btn-primary">
                                {selectedPricing ? t.common?.save || 'Enregistrer' : t.common?.add || 'Ajouter'}
                            </button>
                            <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => {
                                    const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
                                    if (modal) modal.close();
                                }}
                            >
                                {t.common?.cancel || 'Annuler'}
                            </button>
                        </div>
                    </form>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default AgencyPricingsPage;
