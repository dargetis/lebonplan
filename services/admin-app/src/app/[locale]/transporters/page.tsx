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
import { StatusBadge } from '@/components/ui/status-badge';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { TransporterZonesSelector } from '@/components/logistics/transporter-zones-selector';
import { Plus, Edit, Trash2, Truck } from 'lucide-react';
import { KycStatus, Transporter, TransporterType, User } from '@/models';
import { userSearchGetOneFetchers } from '@/utils/resource-select-fetchers';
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

const TRANSPORTER_TYPES: TransporterType[] = ['TAXI', 'MOTO', 'VELO', 'CARGO', 'BUS', 'CAMION'];
const KYC_STATUSES: KycStatus[] = ['pending', 'approved', 'rejected', 'exempt'];

const TransportersPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [kycFilter, setKycFilter] = useState<KycStatus | ''>('');
    const [selectedTransporter, setSelectedTransporter] = useState<Transporter | null>(null);
    const [representantId, setRepresentantId] = useState<string>('');
    const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
    const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
    const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);
    const [zones, setZones] = useState<string[]>([]);
    const [transporterToDelete, setTransporterToDelete] = useState<Transporter | null>(null);

    useEffect(() => {
        if (selectedTransporter) {
            setCapacityWeightGrams(selectedTransporter.capacityWeightGrams ?? null);
            setCapacityHeightCm(selectedTransporter.capacityHeightCm ?? null);
            setCapacityWidthCm(selectedTransporter.capacityWidthCm ?? null);
            setZones(Array.isArray(selectedTransporter.zones) ? selectedTransporter.zones : []);
        } else {
            setCapacityWeightGrams(null);
            setCapacityHeightCm(null);
            setCapacityWidthCm(null);
            setZones([]);
        }
    }, [selectedTransporter]);

    // Hooks Refine
    const { result: transportersResult, query: transportersQuery } = useList<Transporter>({
        resource: "transporters",
        filters: kycFilter ? [{ field: 'kycStatus', operator: 'eq', value: kycFilter }] : [],
        pagination: {
            currentPage: page,
            pageSize,
            mode: "server",
        },
    });

    const transporters = transportersResult.data ?? [];
    const total = transportersResult.total;
    const isLoading = transportersQuery.isLoading;
    const refetch = transportersQuery.refetch;

    const { mutate: createTransporter } = useCreate();
    const { mutate: updateTransporter } = useUpdate();
    const { mutate: deleteTransporter } = useDelete();
    const { mutate: customMutation } = useCustomMutation();

    // Définition des colonnes du tableau
    const columns: TableColumn<Transporter>[] = [
        {
            key: 'name',
            title: t.transporters.name,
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
            key: 'representantId',
            title: t.transporters.representative,
            render: (record) => (
                <div className="text-sm">
                    ID: {record.representantId.substring(0, 8)}...
                </div>
            ),
        },
        {
            key: 'phone',
            title: t.transporters.contact,
            render: (record) => (
                <div>
                    <div>{record.phoneNumber || '-'}</div>
                    <div className="text-xs text-gray-500">{record.email || '-'}</div>
                </div>
            ),
        },
        {
            key: 'capacity',
            title: 'Capacité',
            render: (record) => (
                <div className="text-sm">
                    {(record.capacityWeightGrams / 1000).toFixed(1)} kg
                </div>
            ),
        },
        {
            key: 'status',
            title: 'Statut',
            render: (record) => (
                <div>
                    <StatusBadge
                        type={record.isAvailable ? 'success' : 'warning'}
                        label={record.isAvailable ? 'Disponible' : 'Indisponible'}
                    />
                    <div className="text-xs text-gray-500 mt-1">{record.status}</div>
                </div>
            ),
        },
        {
            key: 'kycStatus',
            title: 'KYC',
            render: (record) => (
                <StatusBadge
                    type={
                        record.kycStatus === 'approved' || record.kycStatus === 'exempt'
                            ? 'success'
                            : record.kycStatus === 'rejected'
                                ? 'error'
                                : 'warning'
                    }
                    label={record.kycStatus}
                />
            ),
        },
        {
            key: 'createdAt',
            title: t.transporters.createdAt || 'Date création',
            render: (record) => new Date(record.createdAt).toLocaleDateString(),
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
                    <Link href={`/${locale}/transporters/kyc?id=${record.id}`} className="btn btn-xs btn-outline">
                        KYC
                    </Link>
                    <button
                        className="btn btn-xs btn-success"
                        onClick={() => handleApprove(record.id)}
                    >
                        OK
                    </button>
                    <button
                        className="btn btn-xs btn-warning"
                        onClick={() => handleReject(record.id)}
                    >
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
        setSelectedTransporter(null);
        setRepresentantId('');
        setCapacityWeightGrams(null);
        setCapacityHeightCm(null);
        setCapacityWidthCm(null);
        setZones([]);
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
        if (!transporterToDelete) {
            return;
        }

        deleteTransporter(
            {
                resource: "transporters",
                id: transporterToDelete.id,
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

    const handleApprove = (id: string) => {
        customMutation(
            {
                url: `${LOGISTICS_SERVICE_URL}/admin/transporters/${id}/approve`,
                method: 'post',
                values: {},
            },
            {
                onSuccess: () => refetch(),
            },
        );
    };

    const handleReject = (id: string) => {
        const reason = window.prompt('Motif du rejet KYC');
        if (!reason) return;

        customMutation(
            {
                url: `${LOGISTICS_SERVICE_URL}/admin/transporters/${id}/reject`,
                method: 'post',
                values: { reason },
            },
            {
                onSuccess: () => refetch(),
            },
        );
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        const transporterData = {
            representantId: representantId,
            name: formData.get('name') as string,
            type: formData.get('type') as TransporterType,
            capacityWeightGrams: parseInt(formData.get('capacityWeightGrams') as string),
            capacityHeightCm: parseInt(formData.get('capacityHeightCm') as string),
            capacityWidthCm: parseInt(formData.get('capacityWidthCm') as string),
            zones: ((formData.get('zones') as string) ?? '').split(',').map((s) => s.trim()).filter(Boolean),
            phoneNumber: formData.get('phoneNumber') as string,
            email: formData.get('email') as string || undefined,
            licenseNumber: formData.get('licenseNumber') as string || undefined,
            vehicleInfo: formData.get('vehicleInfo') as string || undefined,
            status: 'LIBRE' as const,
            isAvailable: true,
        };

        if (selectedTransporter) {
            updateTransporter(
                {
                    resource: "transporters",
                    id: selectedTransporter.id,
                    values: transporterData,
                },
                {
                    onSuccess: () => {
                        refetch();
                        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                    },
                    onError: (error) => {
                        console.error('Error updating transporter:', error);
                        alert('Erreur lors de la mise à jour');
                    },
                }
            );
        } else {
            createTransporter(
                {
                    resource: "transporters",
                    values: transporterData,
                },
                {
                    onSuccess: () => {
                        refetch();
                        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                    },
                    onError: (error) => {
                        console.error('Error creating transporter:', error);
                        alert('Erreur lors de la création');
                    },
                }
            );
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{t.sidebar.transporters || 'Tous les Transporteurs'}</h1>
                        <p className="text-sm text-gray-600 mt-1">
                            Gérer tous les transporteurs de la plateforme
                        </p>
                    </div>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        {t.common.add || 'Ajouter'}
                    </button>
                </div>

                {/* Filters */}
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

                {/* Table */}
                <div className="shadow-xl card bg-base-100">
                    <div className="p-0 card-body">
                        <Table<Transporter>
                            columns={columns}
                            data={transporters}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun transporteur trouvé"
                        />

                        {/* Pagination */}
                        {total && total > pageSize && (
                            <div className="p-4">
                                <Pagination
                                    current={page}
                                    total={total}
                                    pageSize={pageSize}
                                    onChange={setPage}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={!!transporterToDelete}
                title="Confirmer la suppression"
                message={
                    <>
                        Le transporteur <span className="font-semibold">{transporterToDelete?.name}</span> sera supprimé.
                        Cette action est destructive.
                    </>
                }
                confirmLabel="Supprimer le transporteur"
                onCancel={() => setTransporterToDelete(null)}
                onConfirm={confirmDeleteTransporter}
            />

            {/* Modal Form */}
            <dialog id="transporter_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-3xl">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">
                            {selectedTransporter ? t.myAgency.editTransporter : t.myAgency.addTransporter}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="form-control w-full">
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

                            <div className="form-control w-full">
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

                            <div className="form-control w-full">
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
                                />
                            </div>

                            <QuantityWithUnitInput
                                config={MASS_G_CONFIG}
                                label="Capacité poids"
                                name="capacityWeightGrams"
                                value={capacityWeightGrams}
                                onChange={setCapacityWeightGrams}
                                min={0}
                                required
                                placeholder="50000"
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
                                placeholder="200"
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
                                placeholder="150"
                                renderBelowLabel={({ longLabel }) => <>Largeur en {longLabel}</>}
                            />

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Zones desservies *</span>
                                </label>
                                <TransporterZonesSelector value={zones} onChange={setZones} name="zones" />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Téléphone *</span>
                                </label>
                                <input
                                    type="tel"
                                    name="phoneNumber"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedTransporter?.phoneNumber || ''}
                                    placeholder="+237 6XX XXX XXX"
                                    required
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Email</span>
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedTransporter?.email || ''}
                                    placeholder="transporteur@example.com"
                                />
                            </div>

                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Numéro de licence</span>
                                </label>
                                <input
                                    type="text"
                                    name="licenseNumber"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedTransporter?.licenseNumber || ''}
                                    placeholder="LIC-12345"
                                />
                            </div>

                            <div className="form-control w-full md:col-span-2">
                                <label className="label">
                                    <span className="label-text">Infos véhicule</span>
                                </label>
                                <textarea
                                    name="vehicleInfo"
                                    className="textarea textarea-bordered w-full"
                                    defaultValue={selectedTransporter?.vehicleInfo || ''}
                                    placeholder="Détails sur le véhicule..."
                                    rows={2}
                                />
                            </div>
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {selectedTransporter ? t.common.update : t.common.add}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
                                        if (modal) modal.close();
                                    }}
                                >
                                    {t.common.cancel || 'Annuler'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default TransportersPage;
