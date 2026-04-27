"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { Plus, Edit, Trash2, MapPin } from 'lucide-react';
import { LOGISTICS_SERVICE_URL, GOOGLE_PROXY_BASE_URL } from '@/config/services';
import { userSearchGetOneFetchers } from '@/utils/resource-select-fetchers';
import { RelayPoint, RelayPointStatus, User } from '@/models';
import { AddressSelectionData } from '@lebonplan/shared-address-selector';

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

const RELAY_POINT_STATUSES: RelayPointStatus[] = ['active', 'maintenance', 'full'];

const MyAgencyRelayPointsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [selectedRelayPoint, setSelectedRelayPoint] = useState<RelayPoint | null>(null);
    const [relayPointToDelete, setRelayPointToDelete] = useState<RelayPoint | null>(null);
    const [representantId, setRepresentantId] = useState<string>('');
    const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
    const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
    const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
    const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);

    useEffect(() => {
        if (selectedRelayPoint) {
            setCapacityWeightGrams(selectedRelayPoint.capacityWeightGrams ?? null);
            setCapacityHeightCm(selectedRelayPoint.capacityHeightCm ?? null);
            setCapacityWidthCm(selectedRelayPoint.capacityWidthCm ?? null);
        } else {
            setCapacityWeightGrams(null);
            setCapacityHeightCm(null);
            setCapacityWidthCm(null);
        }
    }, [selectedRelayPoint]);

    // Initialiser l'adresse depuis le point relais sélectionné (city peut être absent si adresse personnalisée)
    useEffect(() => {
        if (selectedRelayPoint && selectedRelayPoint.address) {
            const addressStr = selectedRelayPoint.address;
            setSelectedAddress({
                type: 'google_place',
                googlePlaceId: '',
                latitude: Number(selectedRelayPoint.latitude) || 0,
                longitude: Number(selectedRelayPoint.longitude) || 0,
                accuracy: 50,
                formattedAddress: addressStr,
                displayAddress: addressStr,
                isCustomDisplayAddress: true,
                city: selectedRelayPoint.city ?? '',
            });
        } else {
            setSelectedAddress(null);
        }
    }, [selectedRelayPoint]);

    // ✅ Récupérer l'agence
    const { result: agencyResult } = useCustom({
        url: `${LOGISTICS_SERVICE_URL}/agencies/me`,
        method: "get",
    });

    const agencyId = agencyResult.data?.id;

    // ✅ Lister les points relais de mon agence
    const { result: relayPointsResult, query: relayPointsQuery } = useCustom<RelayPoint[]>({
        url: agencyId ? `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/relay-points` : '',
        method: "get",
        queryOptions: {
            enabled: !!agencyId,
        }
    });

    const relayPoints = (relayPointsResult.data as RelayPoint[]) || [];
    const isLoading = relayPointsQuery.isLoading;
    const refetch = relayPointsQuery.refetch;

    // ✅ Mutations
    const { mutate: createRelayPoint } = useCustomMutation();
    const { mutate: updateRelayPoint } = useCustomMutation();
    const { mutate: deleteRelayPoint } = useCustomMutation();

    const handleAdd = () => {
        setSelectedRelayPoint(null);
        setRepresentantId('');
        setSelectedAddress(null);
        const modal = document.getElementById('relay_point_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (relayPoint: RelayPoint) => {
        setSelectedRelayPoint(relayPoint);
        setRepresentantId(relayPoint.representantId);
        if (relayPoint.address || relayPoint.city) {
            const addressStr = relayPoint.address ?? '';
            setSelectedAddress({
                type: 'google_place',
                googlePlaceId: '',
                latitude: Number(relayPoint.latitude) || 0,
                longitude: Number(relayPoint.longitude) || 0,
                accuracy: 50,
                formattedAddress: addressStr,
                displayAddress: addressStr,
                isCustomDisplayAddress: true,
                city: relayPoint.city ?? '',
            });
        } else {
            setSelectedAddress(null);
        }
        const modal = document.getElementById('relay_point_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (relayPoint: RelayPoint) => {
        setRelayPointToDelete(relayPoint);
    };

    const confirmDeleteRelayPoint = () => {
        if (!relayPointToDelete) return;

        deleteRelayPoint(
            {
                url: `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/relay-points/${relayPointToDelete.id}`,
                method: "delete",
                values: {},
            },
            {
                onSuccess: () => {
                    setRelayPointToDelete(null);
                    refetch();
                },
                onError: (error) => {
                    console.error('Error deleting relay point:', error);
                    alert('Erreur lors de la suppression du point relais');
                },
            }
        );
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        // Utiliser l'adresse sélectionnée si disponible
        const address = selectedAddress?.displayAddress || (formData.get('address') as string);
        const city = selectedAddress?.city || (formData.get('city') as string);
        const latitude = selectedAddress?.latitude || (formData.get('latitude') as string);
        const longitude = selectedAddress?.longitude || (formData.get('longitude') as string);

        const relayPointData = {
            representantId: representantId,
            name: formData.get('name') as string,
            address: address,
            city: city,
            latitude: latitude,
            longitude: longitude,
            capacityWeightGrams: parseInt(formData.get('capacityWeightGrams') as string),
            capacityHeightCm: parseInt(formData.get('capacityHeightCm') as string),
            capacityWidthCm: parseInt(formData.get('capacityWidthCm') as string),
            contactPerson: formData.get('contactPerson') as string || undefined,
            contactPhone: formData.get('contactPhone') as string,
            contactEmail: formData.get('contactEmail') as string || undefined,
            status: formData.get('status') as RelayPointStatus,
            openingHours: formData.get('openingHours') as string || undefined,
            specialInstructions: formData.get('specialInstructions') as string || undefined,
        };

        if (selectedRelayPoint) {
            updateRelayPoint(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/relay-points/${selectedRelayPoint.id}`,
                    method: "put",
                    values: relayPointData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('relay_point_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Error updating relay point:', error);
                        alert('Erreur lors de la mise à jour du point relais');
                    },
                }
            );
        } else {
            createRelayPoint(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agencies/${agencyId}/relay-points`,
                    method: "post",
                    values: relayPointData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('relay_point_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Error creating relay point:', error);
                        alert('Erreur lors de la création du point relais');
                    },
                }
            );
        }
    };

    const columns: TableColumn<RelayPoint>[] = [
        {
            key: 'name',
            title: 'Nom',
            render: (record) => (
                <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-primary" />
                    <div>
                        <div className="font-semibold">{record.name}</div>
                        <div className="text-xs text-gray-500">{record.city}</div>
                    </div>
                </div>
            ),
        },
        {
            key: 'address',
            title: 'Adresse',
            render: (record) => record.address,
        },
        {
            key: 'coordinates',
            title: 'Coordonnées',
            render: (record) => (
                <div className="text-xs">
                    <div>Lat: {record.latitude}</div>
                    <div>Long: {record.longitude}</div>
                </div>
            ),
        },
        {
            key: 'capacity',
            title: 'Capacité',
            render: (record) => (
                <div className="text-xs">
                    <div>{(record.capacityWeightGrams / 1000).toFixed(1)} kg</div>
                    <div>{record.capacityHeightCm} x {record.capacityWidthCm} cm</div>
                </div>
            ),
        },
        {
            key: 'contact',
            title: 'Contact',
            render: (record) => (
                <div className="text-xs">
                    <div>{record.contactPerson || '-'}</div>
                    <div>{record.contactPhone || '-'}</div>
                </div>
            ),
        },
        {
            key: 'status',
            title: 'Statut',
            render: (record) => (
                <span className={`badge ${record.status === 'active' ? 'badge-success' :
                    record.status === 'maintenance' ? 'badge-warning' :
                        'badge-error'
                    }`}>
                    {record.status}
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
                    <h1 className="text-2xl font-bold">{t.myAgency.relayPointsTitle}</h1>
                    <button className="btn btn-primary btn-sm" onClick={handleAdd}>
                        <Plus size={18} />
                        {t.myAgency.addRelayPoint}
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
                        <Table<RelayPoint>
                            columns={columns}
                            data={relayPoints}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun point relais trouvé"
                        />
                    </div>
                </div>
            </div>

            {/* Modal CRUD Point Relais */}
            <dialog id="relay_point_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">
                            {selectedRelayPoint ? t.myAgency.editRelayPoint : t.myAgency.addRelayPoint}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit} className="contents">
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
                                        defaultValue={selectedRelayPoint?.name || ''}
                                        required
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Représentant *</span>
                                    </label>
                                    <ResourceSearchSelect<User>
                                        customFetchers={userSearchGetOneFetchers()}
                                        value={representantId}
                                        onChange={(v) => setRepresentantId(v ?? '')}
                                        placeholder="Rechercher un utilisateur..."
                                        getOptionLabel={(user) => (user.email || user.username) ?? ''}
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
                                        getOptionValue={(user) => String(user.id)}
                                        minSearchChars={2}
                                        className="w-full"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section: Adresse */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Adresse</h4>
                            <div className="form-control w-full">
                                <AddressSelectorField
                                    value={selectedAddress}
                                    onChange={setSelectedAddress}
                                    label="Adresse"
                                    required={true}
                                    googleBaseUrl={GOOGLE_PROXY_BASE_URL}
                                    className="w-full"
                                    showLabel={false}
                                />
                            </div>
                        </div>

                        {/* Section: Capacité et Statut */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Capacité et Statut</h4>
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
                                    label="Hauteur"
                                    name="capacityHeightCm"
                                    value={capacityHeightCm}
                                    onChange={setCapacityHeightCm}
                                    min={0}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Hauteur en {longLabel}</>}
                                />
                                <QuantityWithUnitInput
                                    config={LENGTH_CM_CONFIG}
                                    label="Largeur"
                                    name="capacityWidthCm"
                                    value={capacityWidthCm}
                                    onChange={setCapacityWidthCm}
                                    min={0}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Largeur en {longLabel}</>}
                                />

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Statut *</span>
                                    </label>
                                    <select
                                        name="status"
                                        className="select select-bordered w-full"
                                        defaultValue={selectedRelayPoint?.status || 'active'}
                                        required
                                    >
                                        {RELAY_POINT_STATUSES.map(status => (
                                            <option key={status} value={status}>{status}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Section: Contact */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Contact</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Contact (Nom)</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="contactPerson"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedRelayPoint?.contactPerson || ''}
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Téléphone *</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="contactPhone"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedRelayPoint?.contactPhone || ''}
                                        required
                                    />
                                </div>

                                <div className="form-control md:col-span-2">
                                    <label className="label">
                                        <span className="label-text">Email</span>
                                    </label>
                                    <input
                                        type="email"
                                        name="contactEmail"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedRelayPoint?.contactEmail || ''}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section: Informations supplémentaires */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Informations supplémentaires</h4>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Horaires d'ouverture</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="openingHours"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedRelayPoint?.openingHours || ''}
                                        placeholder="Lun-Ven: 8h-18h"
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Instructions spéciales</span>
                                    </label>
                                    <textarea
                                        name="specialInstructions"
                                        className="textarea textarea-bordered w-full"
                                        defaultValue={selectedRelayPoint?.specialInstructions || ''}
                                        rows={3}
                                    />
                                </div>
                            </div>
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {selectedRelayPoint ? t.common.save : t.common.add}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('relay_point_modal') as HTMLDialogElement;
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

            <dialog id="relay_point_delete_modal" className={`modal ${relayPointToDelete ? 'modal-open' : ''}`}>
                <div className="modal-box max-w-md">
                    <h3 className="font-bold text-lg">Confirmer la suppression</h3>
                    <p className="py-4 text-sm text-base-content/70">
                        Le point relais <span className="font-semibold">{relayPointToDelete?.name}</span> sera retiré de votre agence.
                        Vérifiez d’abord qu’aucun flux logistique critique ne repose encore dessus.
                    </p>
                    <div className="modal-action">
                        <button className="btn btn-ghost" onClick={() => setRelayPointToDelete(null)}>
                            Annuler
                        </button>
                        <button className="btn btn-error" onClick={confirmDeleteRelayPoint}>
                            Supprimer le point relais
                        </button>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop">
                    <button onClick={() => setRelayPointToDelete(null)}>close</button>
                </form>
            </dialog>
        </MainLayout>
    );
};

export default MyAgencyRelayPointsPage;
