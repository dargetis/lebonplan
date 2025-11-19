"use client";

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useList, useCreate, useUpdate, useDelete } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { Plus, Edit, Trash2, MapPin } from 'lucide-react';
import { USERS_SERVICE_URL } from '@/config/services';
import { User } from '@/models';

interface RelayPoint {
    id: string;
    representantId: string;
    name: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
    metadata?: any;
    capacityWeightGrams: number;
    capacityHeightCm: number;
    capacityWidthCm: number;
    contactPerson: string;
    contactPhone: string;
    contactEmail: string;
    status: 'active' | 'maintenance' | 'full';
    openingHours?: string;
    specialInstructions?: string;
    createdAt: string;
    updatedAt: string;
}

const DepotsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedRelayPoint, setSelectedRelayPoint] = useState<RelayPoint | null>(null);
    const [representantId, setRepresentantId] = useState<string>('');

    // Hooks Refine
    const { result, query } = useList<RelayPoint>({
        resource: "relay-points",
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
                    href={`https://www.google.com/maps/search/?api=1&query=${record.latitude},${record.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link link-primary flex items-center"
                >
                    <MapPin size={16} className="mr-1" />
                    {record.latitude.toFixed(4)}, {record.longitude.toFixed(4)}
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
                <span className={`badge ${
                    record.status === 'active' ? 'badge-success' :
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

    // Fonction de recherche
    const handleSearch = () => {
        console.log("Searching for:", searchText);
    };

    // Handlers
    const handleAdd = () => {
        setSelectedRelayPoint(null);
        setRepresentantId('');
        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (relayPoint: RelayPoint) => {
        setSelectedRelayPoint(relayPoint);
        setRepresentantId(relayPoint.representantId);
        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (relayPoint: RelayPoint) => {
        if (window.confirm(`Êtes-vous sûr de vouloir supprimer le point relais "${relayPoint.name}" ?`)) {
            deleteRelayPoint(
                {
                    resource: "relay-points",
                    id: relayPoint.id,
                },
                {
                    onSuccess: () => {
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la suppression:', error);
                        alert('Erreur lors de la suppression du point relais');
                    },
                }
            );
        }
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const relayPointData = {
            representantId: representantId,
            name: formData.get('name') as string,
            address: formData.get('address') as string,
            city: formData.get('city') as string,
            latitude: parseFloat(formData.get('latitude') as string),
            longitude: parseFloat(formData.get('longitude') as string),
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
                    resource: "relay-points",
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
                    resource: "relay-points",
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

                {/* Recherche */}
                <div className="flex justify-end">
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={handleSearch}
                        placeholder={t.common.search}
                        className="w-full md:w-1/3"
                    />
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
            <dialog id="depot_modal" className="modal">
                <div className="modal-box max-w-3xl">
                    <h3 className="font-bold text-lg">
                        {selectedRelayPoint ? 'Modifier le point relais' : 'Ajouter un point relais'}
                    </h3>
                    <form onSubmit={handleSubmit} className="mt-4">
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

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Ville *</span>
                                </label>
                                <input
                                    type="text"
                                    name="city"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedRelayPoint?.city || ''}
                                    required
                                />
                            </div>

                            <div className="form-control w-full md:col-span-2">
                                <label className="label">
                                    <span className="label-text">Adresse *</span>
                                </label>
                                <input
                                    type="text"
                                    name="address"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedRelayPoint?.address || ''}
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Latitude *</span>
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    name="latitude"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedRelayPoint?.latitude || ''}
                                    placeholder="4.0922"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Longitude *</span>
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    name="longitude"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedRelayPoint?.longitude || ''}
                                    placeholder="9.7258"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Représentant *</span>
                                </label>
                                <ResourceSearchSelect<User>
                                    useCustomEndpoint={true}
                                    customUrl={`${USERS_SERVICE_URL}/users/search`}
                                    value={representantId}
                                    onChange={(value) => setRepresentantId(value || '')}
                                    placeholder="Rechercher un utilisateur..."
                                    formatOption={(user) => `${user.username || user.email} (${user.email})`}
                                    formatSelected={(user) => user.username || user.email}
                                    minSearchChars={3}
                                    searchField="q"
                                    localFilter={false}
                                />
                            </div>

                            <div className="form-control w-full">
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

                            <div className="form-control w-full">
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

                            <div className="form-control w-full">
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

                            <div className="form-control w-full">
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

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Capacité poids (grammes) *</span>
                                </label>
                                <input
                                    type="number"
                                    name="capacityWeightGrams"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedRelayPoint?.capacityWeightGrams || ''}
                                    min="0"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Capacité hauteur (cm) *</span>
                                </label>
                                <input
                                    type="number"
                                    name="capacityHeightCm"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedRelayPoint?.capacityHeightCm || ''}
                                    min="0"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Capacité largeur (cm) *</span>
                                </label>
                                <input
                                    type="number"
                                    name="capacityWidthCm"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedRelayPoint?.capacityWidthCm || ''}
                                    min="0"
                                    required
                                />
                            </div>

                            <div className="form-control w-full md:col-span-2">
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

                            <div className="form-control w-full md:col-span-2">
                                <label className="label">
                                    <span className="label-text">Instructions spéciales</span>
                                </label>
                                <textarea
                                    name="specialInstructions"
                                    className="textarea textarea-bordered w-full"
                                    defaultValue={selectedRelayPoint?.specialInstructions || ''}
                                    rows={2}
                                />
                            </div>
                        </div>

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
                    </form>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default DepotsPage;