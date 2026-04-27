"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useList, useCreate, useUpdate, useDelete, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { Plus, Edit, Trash2, MapPin } from 'lucide-react';
import { GOOGLE_PROXY_BASE_URL } from '@/config/services';
import { userSearchGetOneFetchers } from '@/utils/resource-select-fetchers';
import { KycStatus, RelayPoint, User } from '@/models';
import { AddressSelectionData } from '@lebonplan/shared-address-selector';
import { LOGISTICS_SERVICE_URL } from '@/config/services';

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

const KYC_STATUSES: KycStatus[] = ['pending', 'approved', 'rejected', 'exempt'];

const DepotsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [kycFilter, setKycFilter] = useState<KycStatus | ''>('');
    const [selectedRelayPoint, setSelectedRelayPoint] = useState<RelayPoint | null>(null);
    const [representantId, setRepresentantId] = useState<string>('');
    const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
    const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
    const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
    const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);
    const [relayPointToDelete, setRelayPointToDelete] = useState<RelayPoint | null>(null);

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

    // Hooks Refine
    const { result, query } = useList<RelayPoint>({
        resource: "depots",
        filters: kycFilter ? [{ field: 'kycStatus', operator: 'eq', value: kycFilter }] : [],
        pagination: {
            currentPage: page,
            pageSize,
            mode: "server",
        },
    });

    const relayPoints = result.data ?? [];
    const total = result.total;
    const isLoading = query.isLoading;
    const refetch = query.refetch;

    const { mutate: createRelayPoint } = useCreate();
    const { mutate: updateRelayPoint } = useUpdate();
    const { mutate: deleteRelayPoint } = useDelete();
    const { mutate: customMutation } = useCustomMutation();

    // Définition des colonnes du tableau
    const columns: TableColumn<RelayPoint>[] = [
        {
            key: 'name',
            title: 'Nom',
            render: (record) => (
                <div>
                    <div className="font-semibold">{record.name}</div>
                    <div className="text-xs text-gray-500">{record.city}</div>
                </div>
            ),
        },
        {
            key: 'address',
            title: t.depots.address,
            render: (record) => record.address,
        },
        {
            key: 'coordinates',
            title: t.depots.coordinates,
            render: (record) => (
                <a
                    href={`https://www.google.com/maps/search/?api=1&query=${Number(record.latitude)},${Number(record.longitude)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link link-primary flex items-center"
                >
                    <MapPin size={16} className="mr-1" />
                    {Number(record.latitude).toFixed(4)}, {Number(record.longitude).toFixed(4)}
                </a>
            ),
        },
        {
            key: 'contactPerson',
            title: t.depots.representative,
            render: (record) => record.contactPerson,
        },
        {
            key: 'contactPhone',
            title: t.depots.contact,
            render: (record) => (
                <div>
                    <div>{record.contactPhone}</div>
                    <div className="text-xs text-gray-500">{record.contactEmail}</div>
                </div>
            ),
        },
        {
            key: 'status',
            title: 'Statut',
            render: (record) => (
                <div className="space-y-1">
                    <span className={`badge ${record.status === 'active' ? 'badge-success' :
                        record.status === 'maintenance' ? 'badge-warning' :
                            'badge-error'
                        }`}>
                        {record.status}
                    </span>
                    <div>
                        <span className={`badge badge-sm ${record.kycStatus === 'approved' || record.kycStatus === 'exempt'
                            ? 'badge-success'
                            : record.kycStatus === 'rejected'
                                ? 'badge-error'
                                : 'badge-warning'
                            }`}>
                            {record.kycStatus}
                        </span>
                    </div>
                </div>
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
                    <Link href={`/${locale}/relay-points/kyc?id=${record.id}`} className="btn btn-xs btn-outline">
                        KYC
                    </Link>
                    <button className="btn btn-xs btn-success" onClick={() => handleApprove(record.id)}>
                        OK
                    </button>
                    <button className="btn btn-xs btn-warning" onClick={() => handleReject(record.id)}>
                        KO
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
        setSelectedRelayPoint(null);
        setRepresentantId('');
        setSelectedAddress(null);
        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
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
        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (relayPoint: RelayPoint) => {
        setRelayPointToDelete(relayPoint);
    };

    const confirmDeleteRelayPoint = () => {
        if (!relayPointToDelete) {
            return;
        }

        deleteRelayPoint(
            {
                resource: "depots",
                id: relayPointToDelete.id,
            },
            {
                onSuccess: () => {
                    setRelayPointToDelete(null);
                    refetch();
                },
                onError: (error) => {
                    console.error('Erreur lors de la suppression:', error);
                    alert('Erreur lors de la suppression du point relais');
                },
            }
        );
    };

    const handleApprove = (id: string) => {
        customMutation(
            {
                url: `${LOGISTICS_SERVICE_URL}/admin/relay-points/${id}/approve`,
                method: 'post',
                values: {},
            },
            { onSuccess: () => refetch() },
        );
    };

    const handleReject = (id: string) => {
        const reason = window.prompt('Motif du rejet KYC');
        if (!reason) return;

        customMutation(
            {
                url: `${LOGISTICS_SERVICE_URL}/admin/relay-points/${id}/reject`,
                method: 'post',
                values: { reason },
            },
            { onSuccess: () => refetch() },
        );
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        // Utiliser l'adresse sélectionnée si disponible
        const address = selectedAddress?.displayAddress || (formData.get('address') as string);
        const city = selectedAddress?.city || (formData.get('city') as string);
        const latitude = selectedAddress?.latitude || parseFloat(formData.get('latitude') as string);
        const longitude = selectedAddress?.longitude || parseFloat(formData.get('longitude') as string);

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
            contactPerson: formData.get('contactPerson') as string,
            contactPhone: formData.get('contactPhone') as string,
            contactEmail: formData.get('contactEmail') as string,
            status: formData.get('status') as 'active' | 'maintenance' | 'full',
            openingHours: formData.get('openingHours') as string || undefined,
            specialInstructions: formData.get('specialInstructions') as string || undefined,
        };

        if (selectedRelayPoint) {
            // Mise à jour
            updateRelayPoint(
                {
                    resource: "depots",
                    id: selectedRelayPoint.id,
                    values: relayPointData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la mise à jour:', error);
                        alert('Erreur lors de la mise à jour du point relais');
                    },
                }
            );
        } else {
            // Création
            createRelayPoint(
                {
                    resource: "depots",
                    values: relayPointData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la création:', error);
                        alert('Erreur lors de la création du point relais');
                    },
                }
            );
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">{t.depots.title}</h1>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        {t.common.add}
                    </button>
                </div>

                {/* Filtres */}
                <div className="flex justify-end">
                    <div className="flex w-full gap-3 md:w-auto">
                        <select
                            className="select select-bordered"
                            value={kycFilter}
                            onChange={(e) => {
                                setPage(1);
                                setKycFilter(e.target.value as KycStatus | '');
                            }}
                        >
                            <option value="">Tous les KYC</option>
                            {KYC_STATUSES.map((status) => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Tableau des points relais */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<RelayPoint>
                            columns={columns}
                            data={relayPoints}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun point relais trouvé"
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

            {/* Modal CRUD Point Relais */}
            <dialog id="depot_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">
                            {selectedRelayPoint ? 'Modifier le point relais' : 'Ajouter un point relais'}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-6">
                        {/* Section: Informations de base */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Informations de base</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text">Nom du point relais *</span>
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
                                        <option value="active">Actif</option>
                                        <option value="maintenance">Maintenance</option>
                                        <option value="full">Complet</option>
                                    </select>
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
                                    showLabel={false}
                                    className="w-full"
                                />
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
                                    label="Capacité hauteur"
                                    name="capacityHeightCm"
                                    value={capacityHeightCm}
                                    onChange={setCapacityHeightCm}
                                    min={0}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Hauteur en {longLabel}</>}
                                />
                                <QuantityWithUnitInput
                                    config={LENGTH_CM_CONFIG}
                                    label="Capacité largeur"
                                    name="capacityWidthCm"
                                    value={capacityWidthCm}
                                    onChange={setCapacityWidthCm}
                                    min={0}
                                    required
                                    renderBelowLabel={({ longLabel }) => <>Largeur en {longLabel}</>}
                                />
                            </div>
                        </div>

                        {/* Section: Contact */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Contact</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Contact (Nom) *</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="contactPerson"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedRelayPoint?.contactPerson || ''}
                                        required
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
                                        placeholder="+237 6XXXXXXXX"
                                        required
                                    />
                                </div>

                                <div className="form-control md:col-span-2">
                                    <label className="label">
                                        <span className="label-text">Email *</span>
                                    </label>
                                    <input
                                        type="email"
                                        name="contactEmail"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedRelayPoint?.contactEmail || ''}
                                        required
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
                                        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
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

            <ConfirmDialog
                open={!!relayPointToDelete}
                title="Confirmer la suppression"
                message={
                    <>
                        Le point relais <span className="font-semibold">{relayPointToDelete?.name}</span> sera supprimé.
                        Cette action est destructive.
                    </>
                }
                confirmLabel="Supprimer le point relais"
                onCancel={() => setRelayPointToDelete(null)}
                onConfirm={confirmDeleteRelayPoint}
            />
        </MainLayout>
    );
};

export default DepotsPage;
