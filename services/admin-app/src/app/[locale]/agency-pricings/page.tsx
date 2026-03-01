"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList, useCreate, useUpdate, useDelete } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { Edit, Trash2, Plus, DollarSign } from 'lucide-react';
import { RelayPoint, AgencyPricing, Agency } from '@/models';

const MASS_GRAMS_CONFIG: QuantityWithUnitConfig = {
    returnUnit: 'g',
    units: [
        { id: 't', shortLabel: 't', longLabel: 'tonne(s)', factorToBase: 1000000 },
        { id: 'kg', shortLabel: 'kg', longLabel: 'kilogramme(s)', factorToBase: 1000 },
        { id: 'g', shortLabel: 'g', longLabel: 'gramme(s)', factorToBase: 1 },
    ],
};

const AgencyPricingsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedPricing, setSelectedPricing] = useState<AgencyPricing | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [agencyId, setAgencyId] = useState<string>('');
    const [fromRelayPointId, setFromRelayPointId] = useState<string>('');
    const [toRelayPointId, setToRelayPointId] = useState<string>('');
    const [maxWeightGrams, setMaxWeightGrams] = useState<number | null>(null);

    useEffect(() => {
        if (selectedPricing != null) {
            setMaxWeightGrams(selectedPricing.maxWeightGrams ?? null);
        } else {
            setMaxWeightGrams(null);
        }
    }, [selectedPricing]);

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
            key: 'agency',
            title: t.agencyPricings?.agency || 'Agence',
            render: (record) => (
                <div className="text-sm">
                    {record.agencyId.substring(0, 8)}...
                </div>
            ),
        },
        {
            key: 'pricePerGram',
            title: t.agencyPricings?.pricePerGram || 'Prix / g',
            render: (record) => (
                <div className="flex items-center gap-1">
                    <DollarSign size={14} className="text-success" />
                    <span className="font-semibold">{record.pricePerGramFCFA} FCFA</span>
                </div>
            ),
        },
        {
            key: 'maxWeight',
            title: t.agencyPricings?.maxWeight || 'Poids Max',
            render: (record) => (
                <span className="badge badge-neutral">{record.maxWeightGrams} g</span>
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
        setAgencyId('');
        setFromRelayPointId('');
        setToRelayPointId('');
        setIsModalOpen(true);
        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (pricing: AgencyPricing) => {
        setSelectedPricing(pricing);
        setAgencyId(pricing.agencyId);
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
            agencyId: agencyId,
            fromRelayPointId: fromRelayPointId,
            toRelayPointId: toRelayPointId,
            pricePerGramFCFA: Number(formData.get('pricePerGramFCFA')),
            maxWeightGrams: Number(formData.get('maxWeightGrams')),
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
            <dialog id="pricing_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="text-lg font-bold">
                            {selectedPricing ? 'Modifier le tarif' : 'Ajouter un tarif'}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-6">
                        {/* Section: Informations générales */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Informations générales</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Agence *</span>
                                    </label>
                                    <ResourceSearchSelect<Agency>
                                        resource="agencies"
                                        value={agencyId}
                                        onChange={(value) => setAgencyId(value || '')}
                                        placeholder="Sélectionner une agence..."
                                        getOptionLabel={(agency) => agency.name}
                                        getOptionValue={(agency) => String(agency.id)}
                                        minSearchChars={2}
                                        localFilter={true}
                                        className="w-full"
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Statut *</span>
                                    </label>
                                    <div className="flex items-center h-12">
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
                                </div>
                            </div>
                        </div>

                        {/* Section: Itinéraire */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Itinéraire</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Point de départ *</span>
                                    </label>
                                    <ResourceSearchSelect<RelayPoint>
                                        resource="relay-points"
                                        value={fromRelayPointId}
                                        onChange={(value) => setFromRelayPointId(value || '')}
                                        placeholder="Sélectionner un point relais..."
                                        getOptionLabel={(rp) => rp.name}
                                        getOptionValue={(rp) => String(rp.id)}
                                        minSearchChars={2}
                                        localFilter={true}
                                        className="w-full"
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Point d'arrivée *</span>
                                    </label>
                                    <ResourceSearchSelect<RelayPoint>
                                        resource="relay-points"
                                        value={toRelayPointId}
                                        onChange={(value) => setToRelayPointId(value || '')}
                                        placeholder="Sélectionner un point relais..."
                                        getOptionLabel={(rp) => rp.name}
                                        getOptionValue={(rp) => String(rp.id)}
                                        minSearchChars={2}
                                        localFilter={true}
                                        className="w-full"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section: Tarification */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Tarification</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Prix par gramme (FCFA) *</span>
                                    </label>
                                    <input
                                        type="number"
                                        name="pricePerGramFCFA"
                                        defaultValue={selectedPricing?.pricePerGramFCFA || ''}
                                        className="input input-bordered w-full"
                                        placeholder="Ex: 1"
                                        min="0"
                                        required
                                    />
                                </div>

                                <QuantityWithUnitInput
                                    config={MASS_GRAMS_CONFIG}
                                    label="Poids maximum"
                                    name="maxWeightGrams"
                                    value={maxWeightGrams}
                                    onChange={setMaxWeightGrams}
                                    min={0}
                                    required
                                    placeholder="Ex: 50000"
                                    renderBelowLabel={({ longLabel }) => <>Poids max en {longLabel}</>}
                                />

                                <div className="form-control">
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
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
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
                        </div>
                    </form>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default AgencyPricingsPage;
