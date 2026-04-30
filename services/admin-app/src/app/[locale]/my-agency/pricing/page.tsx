"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { Table, TableColumn } from '@/components/ui/table';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { Plus, Edit, Trash2, DollarSign } from 'lucide-react';
import { LOGISTICS_SERVICE_URL } from '@/config/services';
import { agencyRelayPointsFetchers } from '@/utils/resource-select-fetchers';
import { AgencyPricing, RelayPoint } from '@/models';

const MASS_GRAMS_CONFIG: QuantityWithUnitConfig = {
    returnUnit: 'g',
    units: [
        { id: 't', shortLabel: 't', longLabel: 'tonne(s)', factorToBase: 1000000 },
        { id: 'kg', shortLabel: 'kg', longLabel: 'kilogramme(s)', factorToBase: 1000 },
        { id: 'g', shortLabel: 'g', longLabel: 'gramme(s)', factorToBase: 1 },
    ],
};

const MyAgencyPricingPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [selectedPricing, setSelectedPricing] = useState<AgencyPricing | null>(null);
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

    // ✅ Récupérer l'agence
    const { result: agencyResult } = useCustom({
        url: `${LOGISTICS_SERVICE_URL}/agencies/me`,
        method: "get",
    });

    const agencyId = agencyResult.data?.id;

    // ✅ Lister les tarifs de mon agence
    const { result: pricingsResult, query: pricingsQuery } = useCustom({
        url: agencyId ? `${LOGISTICS_SERVICE_URL}/agency-pricings/agency/${agencyId}` : '',
        method: "get",
        queryOptions: {
            enabled: !!agencyId,
        }
    });

    const pricings = (pricingsResult.data as AgencyPricing[]) || [];
    const isLoading = pricingsQuery.isLoading;
    const refetch = pricingsQuery.refetch;

    // ✅ Lister les points relais de l'agence pour les dropdowns
    const { result: relayPointsResult } = useCustom<RelayPoint[]>({
        url: agencyId ? `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/relay-points` : '',
        method: "get",
        queryOptions: {
            enabled: !!agencyId,
        }
    });

    const relayPoints = (relayPointsResult.data as RelayPoint[]) || [];

    // ✅ Mutations
    const { mutate: createPricing } = useCustomMutation();
    const { mutate: updatePricing } = useCustomMutation();
    const { mutate: deletePricing } = useCustomMutation();

    const handleAdd = () => {
        setSelectedPricing(null);
        setFromRelayPointId('');
        setToRelayPointId('');
        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (pricing: AgencyPricing) => {
        setSelectedPricing(pricing);
        setFromRelayPointId(pricing.fromRelayPointId);
        setToRelayPointId(pricing.toRelayPointId);
        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (pricing: AgencyPricing) => {
        if (window.confirm(`Êtes-vous sûr de vouloir supprimer ce tarif ?`)) {
            deletePricing(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agency-pricings/${pricing.id}`,
                    method: "delete",
                    values: {},
                },
                {
                    onSuccess: () => refetch(),
                    onError: (error) => {
                        console.error('Error deleting pricing:', error);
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
            agencyId: agencyId!,
            fromRelayPointId: fromRelayPointId,
            toRelayPointId: toRelayPointId,
            pricePerGramFCFA: parseInt(formData.get('pricePerGramFCFA') as string),
            maxWeightGrams: parseInt(formData.get('maxWeightGrams') as string),
            estimatedDays: parseInt(formData.get('estimatedDays') as string) || 1,
            isActive: formData.get('isActive') === 'true',
        };

        if (selectedPricing) {
            updatePricing(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agency-pricings/${selectedPricing.id}`,
                    method: "put",
                    values: pricingData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Error updating pricing:', error);
                        alert('Erreur lors de la mise à jour du tarif');
                    },
                }
            );
        } else {
            createPricing(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agency-pricings`,
                    method: "post",
                    values: pricingData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Error creating pricing:', error);
                        alert('Erreur lors de la création du tarif');
                    },
                }
            );
        }
    };

    const getRelayPointName = (id: string) => {
        const rp = relayPoints.find((r: RelayPoint) => r.id === id);
        return rp ? `${rp.name} (${rp.city})` : id;
    };

    const columns: TableColumn<AgencyPricing>[] = [
        {
            key: 'route',
            title: 'Itinéraire',
            render: (record) => (
                <div>
                    <div className="font-semibold">{getRelayPointName(record.fromRelayPointId)}</div>
                    <div className="text-xs text-gray-500">→ {getRelayPointName(record.toRelayPointId)}</div>
                </div>
            ),
        },
        {
            key: 'price',
            title: 'Prix / g',
            render: (record) => `${record.pricePerGramFCFA} FCFA`,
        },
        {
            key: 'maxWeight',
            title: 'Poids Max',
            render: (record) => `${record.maxWeightGrams} g`,
        },
        {
            key: 'estimatedDays',
            title: 'Durée',
            render: (record) => `${record.estimatedDays || 1} jour(s)`,
        },
        {
            key: 'status',
            title: 'Statut',
            render: (record) => (
                <span className={`badge ${record.isActive ? 'badge-success' : 'badge-error'}`}>
                    {record.isActive ? 'Actif' : 'Inactif'}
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

    if (!agencyId) {
        return (
            <MainLayout translations={t}>
                <div className="alert alert-warning">
                    <span>{t.myAgency.noAgency}</span>
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <DollarSign size={32} className="text-primary" />
                        <h1 className="text-2xl font-bold">{t.myAgency.pricingTitle}</h1>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={handleAdd}>
                        <Plus size={18} />
                        {t.myAgency.addPricing}
                    </button>
                </div>

                {relayPoints.length < 2 && (
                    <div className="alert alert-info">
                        <span>Vous devez avoir au moins 2 points relais pour créer des tarifs inter-ville.</span>
                    </div>
                )}

                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<AgencyPricing>
                            columns={columns}
                            data={pricings}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun tarif configuré"
                        />
                    </div>
                </div>
            </div>

            {/* Modal CRUD Pricing */}
            <dialog id="pricing_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">
                            {selectedPricing ? t.myAgency.editPricing : t.myAgency.addPricing}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-6">
                        {/* Section: Itinéraire */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Itinéraire</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Point de départ *</span>
                                    </label>
                                    <ResourceSearchSelect<RelayPoint>
                                        customFetchers={agencyRelayPointsFetchers(
                                            agencyId != null ? String(agencyId) : undefined
                                        )}
                                        value={fromRelayPointId}
                                        onChange={(v) => setFromRelayPointId(v ?? '')}
                                        placeholder="Sélectionner un point relais..."
                                        getOptionLabel={(rp) => rp.name ?? ''}
                                        getOptionValue={(rp) => String(rp.id)}
                                        minSearchChars={2}
                                        className="w-full"
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Point d'arrivée *</span>
                                    </label>
                                    <ResourceSearchSelect<RelayPoint>
                                        customFetchers={agencyRelayPointsFetchers(
                                            agencyId != null ? String(agencyId) : undefined
                                        )}
                                        value={toRelayPointId}
                                        onChange={(v) => setToRelayPointId(v ?? '')}
                                        placeholder="Sélectionner un point relais..."
                                        getOptionLabel={(rp) => rp.name ?? ''}
                                        getOptionValue={(rp) => String(rp.id)}
                                        minSearchChars={2}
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
                                        className="input input-bordered w-full"
                                        defaultValue={selectedPricing?.pricePerGramFCFA || ''}
                                        min="0"
                                        required
                                    />
                                </div>

                                <QuantityWithUnitInput
                                    config={MASS_GRAMS_CONFIG}
                                    label="Poids max"
                                    name="maxWeightGrams"
                                    value={maxWeightGrams}
                                    onChange={setMaxWeightGrams}
                                    min={1}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Poids max en {longLabel}</>}
                                />

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Durée estimée (jours) *</span>
                                    </label>
                                    <input
                                        type="number"
                                        name="estimatedDays"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedPricing?.estimatedDays || 1}
                                        min="1"
                                        required
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Statut *</span>
                                    </label>
                                    <select
                                        name="isActive"
                                        className="select select-bordered w-full"
                                        defaultValue={selectedPricing?.isActive !== undefined ? selectedPricing.isActive.toString() : 'true'}
                                        required
                                    >
                                        <option value="true">Actif</option>
                                        <option value="false">Inactif</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {selectedPricing ? t.common.save : t.common.add}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('pricing_modal') as HTMLDialogElement;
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

export default MyAgencyPricingPage;
