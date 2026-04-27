"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { Plus, Edit, Trash2, Truck } from 'lucide-react';
import { LOGISTICS_SERVICE_URL } from '@/config/services';
import { userSearchGetOneFetchers } from '@/utils/resource-select-fetchers';
import { Transporter, TransporterType, User } from '@/models';

const MASS_G_CONFIG: QuantityWithUnitConfig = {
    returnUnit: 'g',
    units: [
        { id: 'kg', shortLabel: 'kg', longLabel: 'kilogramme(s)', factorToBase: 1000 },
        { id: 'g', shortLabel: 'g', longLabel: 'gramme(s)', factorToBase: 1 },
    ],
};
const LENGTH_CM_CONFIG: QuantityWithUnitConfig = {
    returnUnit: 'cm',
    units: [
        { id: 'm', shortLabel: 'm', longLabel: 'mètre(s)', factorToBase: 100 },
        { id: 'dm', shortLabel: 'dm', longLabel: 'décimètre(s)', factorToBase: 10 },
        { id: 'cm', shortLabel: 'cm', longLabel: 'centimètre(s)', factorToBase: 1 },
        { id: 'mm', shortLabel: 'mm', longLabel: 'millimètre(s)', factorToBase: 0.1 },
    ],
};

const TRANSPORTER_TYPES: TransporterType[] = ['TAXI', 'MOTO', 'VELO', 'CARGO', 'BUS', 'CAMION'];

const MyAgencyTransportersPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedTransporter, setSelectedTransporter] = useState<Transporter | null>(null);
    const [transporterToDelete, setTransporterToDelete] = useState<Transporter | null>(null);
    const [representantId, setRepresentantId] = useState<string>('');
    const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
    const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
    const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);

    useEffect(() => {
        if (selectedTransporter) {
            setCapacityWeightGrams(selectedTransporter.capacityWeightGrams ?? null);
            setCapacityHeightCm(selectedTransporter.capacityHeightCm ?? null);
            setCapacityWidthCm(selectedTransporter.capacityWidthCm ?? null);
        } else {
            setCapacityWeightGrams(null);
            setCapacityHeightCm(null);
            setCapacityWidthCm(null);
        }
    }, [selectedTransporter]);

    // ✅ Récupérer l'agence pour obtenir l'agencyId
    const { result: agencyResult } = useCustom({
        url: `${LOGISTICS_SERVICE_URL}/agencies/me`,
        method: "get",
    });

    const agencyId = agencyResult.data?.id;

    // ✅ Lister les transporteurs de mon agence
    const { result: transportersResult, query: transportersQuery } = useCustom<Transporter[]>({
        url: agencyId ? `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/transporters` : '',
        method: "get",
        queryOptions: {
            enabled: !!agencyId,
        }
    });

    const transporters = (transportersResult.data as Transporter[]) || [];
    const isLoading = transportersQuery.isLoading;
    const refetch = transportersQuery.refetch;

    // ✅ Mutations custom pour les transporteurs
    const { mutate: createTransporter } = useCustomMutation();
    const { mutate: updateTransporter } = useCustomMutation();
    const { mutate: deleteTransporter } = useCustomMutation();

    const handleAdd = () => {
        setSelectedTransporter(null);
        setRepresentantId('');
        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (transporter: Transporter) => {
        setSelectedTransporter(transporter);
        setRepresentantId(transporter.representantId);
        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (transporter: Transporter) => {
        setTransporterToDelete(transporter);
    };

    const confirmDeleteTransporter = () => {
        if (!transporterToDelete) return;

        deleteTransporter(
            {
                url: `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/transporters/${transporterToDelete.id}`,
                method: "delete",
                values: {},
            },
            {
                onSuccess: () => {
                    setTransporterToDelete(null);
                    refetch();
                },
                onError: (error) => {
                    console.error('Error deleting transporter:', error);
                    alert('Erreur lors de la suppression du transporteur');
                },
            }
        );
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        const transporterData = {
            representantId: representantId,
            name: formData.get('name') as string,
            type: formData.get('type') as string,
            capacityWeightGrams: parseInt(formData.get('capacityWeightGrams') as string),
            capacityHeightCm: parseInt(formData.get('capacityHeightCm') as string),
            capacityWidthCm: parseInt(formData.get('capacityWidthCm') as string),
            zones: ((formData.get('zones') as string) ?? '').split(',').map((s) => s.trim()).filter(Boolean),
            phoneNumber: formData.get('phoneNumber') as string,
            email: formData.get('email') as string || undefined,
            licenseNumber: formData.get('licenseNumber') as string || undefined,
            vehicleInfo: formData.get('vehicleInfo') as string || undefined,
        };

        if (selectedTransporter) {
            // ✅ Mise à jour
            updateTransporter(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/transporters/${selectedTransporter.id}`,
                    method: "put",
                    values: transporterData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Error updating transporter:', error);
                        alert('Erreur lors de la mise à jour du transporteur');
                    },
                }
            );
        } else {
            // ✅ Création (POST create + associate)
            createTransporter(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/transporters`,
                    method: "post",
                    values: transporterData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Error creating transporter:', error);
                        alert('Erreur lors de la création du transporteur');
                    },
                }
            );
        }
    };

    const columns: TableColumn<Transporter>[] = [
        {
            key: 'name',
            title: 'Nom',
            render: (record) => (
                <div className="flex items-center gap-2">
                    <Truck size={18} className="text-primary" />
                    <div>
                        <div className="font-semibold">{record.name}</div>
                        <div className="text-xs text-gray-500">{record.type}</div>
                    </div>
                </div>
            ),
        },
        {
            key: 'capacity',
            title: 'Capacité',
            render: (record) => (
                <div>
                    <div>{(record.capacityWeightGrams / 1000).toFixed(1)} kg</div>
                    <div className="text-xs text-gray-500">
                        {record.capacityHeightCm} x {record.capacityWidthCm} cm
                    </div>
                </div>
            ),
        },
        {
            key: 'zones',
            title: 'Zones',
            render: (record) => Array.isArray(record.zones) ? record.zones.join(', ') : record.zones,
        },
        {
            key: 'contact',
            title: 'Contact',
            render: (record) => (
                <div>
                    <div>{record.phoneNumber || '-'}</div>
                    <div className="text-xs text-gray-500">{record.email || '-'}</div>
                </div>
            ),
        },
        {
            key: 'license',
            title: 'Licence',
            render: (record) => record.licenseNumber || '-',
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
                    <h1 className="text-2xl font-bold">{t.myAgency.transportersTitle}</h1>
                    <button className="btn btn-primary btn-sm" onClick={handleAdd}>
                        <Plus size={18} />
                        {t.myAgency.addTransporter}
                    </button>
                </div>

                <div className="flex justify-end">
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={() => { }}
                        placeholder={t.common.search}
                        className="w-full md:w-1/3"
                    />
                </div>

                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<Transporter>
                            columns={columns}
                            data={transporters}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun transporteur trouvé"
                        />
                    </div>
                </div>
            </div>

            {/* Modal CRUD Transporteur */}
            <dialog id="transporter_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">
                            {selectedTransporter ? t.myAgency.editTransporter : t.myAgency.addTransporter}
                        </h3>
                    </div>
                    <form key={selectedTransporter?.id ?? 'new'} onSubmit={handleSubmit} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-6">
                        {/* Section: Informations de base */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Informations de base</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Nom *</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedTransporter?.name || ''}
                                        required
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Type *</span>
                                    </label>
                                    <select
                                        name="type"
                                        className="select select-bordered w-full"
                                        defaultValue={selectedTransporter?.type || ''}
                                        required
                                    >
                                        <option value="">Sélectionner un type</option>
                                        {TRANSPORTER_TYPES.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-control md:col-span-2">
                                    <label className="label">
                                        <span className="label-text">Représentant *</span>
                                    </label>
                                    <ResourceSearchSelect<User>
                                        customFetchers={userSearchGetOneFetchers()}
                                        value={representantId}
                                        onChange={(v) => setRepresentantId(v ?? '')}
                                        placeholder="Rechercher un utilisateur..."
                                        getOptionLabel={(user) => (user.email || user.username) ?? ''}
                                        getOptionValue={(user) => String(user.id)}
                                        formatOptionLabel={(user, { context }) => {
                                            if (context === 'value') {
                                                return <span>{user.email || user.username}</span>;
                                            }
                                            return (
                                                <div className="flex flex-col py-1">
                                                    <span className="font-medium text-sm">{user.email || user.username}</span>
                                                    {user.username && user.email && (
                                                        <span className="text-xs text-base-content/60">{user.username}</span>
                                                    )}
                                                </div>
                                            );
                                        }}
                                        minSearchChars={2}
                                        className="w-full"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section: Capacité */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Capacité</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <QuantityWithUnitInput
                                    config={MASS_G_CONFIG}
                                    label="Capacité poids"
                                    name="capacityWeightGrams"
                                    value={capacityWeightGrams}
                                    onChange={setCapacityWeightGrams}
                                    min={0}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Poids en {longLabel}</>}
                                />
                                <QuantityWithUnitInput
                                    config={LENGTH_CM_CONFIG}
                                    label="Hauteur max"
                                    name="capacityHeightCm"
                                    value={capacityHeightCm}
                                    onChange={setCapacityHeightCm}
                                    min={0}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Hauteur en {longLabel}</>}
                                />
                                <QuantityWithUnitInput
                                    config={LENGTH_CM_CONFIG}
                                    label="Largeur max"
                                    name="capacityWidthCm"
                                    value={capacityWidthCm}
                                    onChange={setCapacityWidthCm}
                                    min={0}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Largeur en {longLabel}</>}
                                />

                                <div className="form-control md:col-span-2">
                                    <label className="label">
                                        <span className="label-text">Zones desservies *</span>
                                    </label>
                                    <textarea
                                        name="zones"
                                        className="textarea textarea-bordered w-full"
                                        defaultValue={Array.isArray(selectedTransporter?.zones) ? selectedTransporter.zones.join(', ') : selectedTransporter?.zones || ''}
                                        placeholder="cm:douala, cm:yaounde"
                                        rows={2}
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section: Contact */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Contact</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Téléphone *</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="phoneNumber"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedTransporter?.phoneNumber || ''}
                                        required
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Email</span>
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedTransporter?.email || ''}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section: Informations véhicule */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Informations véhicule</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Numéro de licence</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="licenseNumber"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedTransporter?.licenseNumber || ''}
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Info véhicule</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="vehicleInfo"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedTransporter?.vehicleInfo || ''}
                                    />
                                </div>
                            </div>
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {selectedTransporter ? t.common.save : t.common.add}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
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

            <dialog id="transporter_delete_modal" className={`modal ${transporterToDelete ? 'modal-open' : ''}`}>
                <div className="modal-box max-w-md">
                    <h3 className="font-bold text-lg">Confirmer la suppression</h3>
                    <p className="py-4 text-sm text-base-content/70">
                        Le transporteur <span className="font-semibold">{transporterToDelete?.name}</span> sera retiré de votre agence.
                        Cette action est destructive et doit rester exceptionnelle.
                    </p>
                    <div className="modal-action">
                        <button className="btn btn-ghost" onClick={() => setTransporterToDelete(null)}>
                            Annuler
                        </button>
                        <button className="btn btn-error" onClick={confirmDeleteTransporter}>
                            Supprimer le transporteur
                        </button>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop">
                    <button onClick={() => setTransporterToDelete(null)}>close</button>
                </form>
            </dialog>
        </MainLayout>
    );
};

export default MyAgencyTransportersPage;
