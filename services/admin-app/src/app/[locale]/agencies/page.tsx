"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useList, useCreate, useUpdate, useDelete } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { StatusBadge } from '@/components/ui/status-badge';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { Plus, Edit, Trash2, Building2, ShieldCheck } from 'lucide-react';
import { Agency, KycStatus, User } from '@/models';
import { userSearchGetOneFetchers } from '@/utils/resource-select-fetchers';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { AddressSelectionData } from '@lebonplan/shared-address-selector';
import { GOOGLE_PROXY_BASE_URL, LOGISTICS_SERVICE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';
import { KYC_STATUS_LABELS, kycStatusBadgeClass } from '@/utils/kyc-labels';

const KYC_STATUSES: KycStatus[] = ['pending', 'approved', 'rejected', 'exempt'];

const AgenciesPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [kycFilter, setKycFilter] = useState<KycStatus | ''>('');
    const [selectedAgency, setSelectedAgency] = useState<Agency | null>(null);
    const [ownerId, setOwnerId] = useState<string>('');
    const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
    const [agencyToDelete, setAgencyToDelete] = useState<Agency | null>(null);
    const [agencyToActivate, setAgencyToActivate] = useState<Agency | null>(null);
    const [activationPending, setActivationPending] = useState(false);

    // Hooks Refine
    const { result: agenciesResult, query: agenciesQuery } = useList<Agency>({
        resource: "agencies",
        filters: kycFilter ? [{ field: 'kycStatus', operator: 'eq', value: kycFilter }] : [],
        pagination: {
            currentPage: page,
            pageSize,
            mode: "server",
        },
    });

    const agencies = agenciesResult.data ?? [];
    const total = agenciesResult.total;
    const isLoading = agenciesQuery.isLoading;
    const refetch = agenciesQuery.refetch;

    const { mutate: createAgency } = useCreate();
    const { mutate: updateAgency } = useUpdate();
    const { mutate: deleteAgency } = useDelete();

    // Définition des colonnes du tableau
    const columns: TableColumn<Agency>[] = [
        {
            key: 'name',
            title: t.agencies.name,
            render: (record) => (
                <div className="flex items-center gap-2">
                    <Building2 size={18} className="text-primary" />
                    <div>
                        <div className="font-semibold">{record.name}</div>
                        <div className="text-xs text-gray-500">{record.city}</div>
                    </div>
                </div>
            ),
        },
        {
            key: 'email',
            title: t.agencies.email,
            render: (record) => (
                <div>
                    <div>{record.email}</div>
                    <div className="text-xs text-gray-500">{record.phoneNumber}</div>
                </div>
            ),
        },
        {
            key: 'address',
            title: t.agencies.address,
            render: (record) => record.address,
        },
        {
            key: 'licenseNumber',
            title: t.agencies.licenseNumber,
            render: (record) => record.licenseNumber || '-',
        },
        {
            key: 'status',
            title: t.agencies.status,
            render: (record) => (
                <div className="flex flex-wrap gap-2">
                    <StatusBadge
                        type={record.isActive ? 'success' : 'error'}
                        label={record.isActive ? t.agencies.active : t.agencies.inactive}
                    />
                    <span className={`badge badge-sm ${kycStatusBadgeClass(record.kycStatus)}`}>
                        {record.kycStatus === 'exempt' ? 'Activée B2B' : KYC_STATUS_LABELS[record.kycStatus]}
                    </span>
                </div>
            ),
        },
        {
            key: 'createdAt',
            title: t.agencies.createdAt,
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
                        title="Modifier"
                        aria-label={`Modifier ${record.name}`}
                    >
                        <Edit size={18} />
                    </button>
                    <Link
                        className="btn btn-xs btn-outline gap-1.5"
                        href={`/${locale}/agencies/kyc?id=${record.id}`}
                        title="Ouvrir le dossier KYC"
                        aria-label={`Ouvrir le dossier KYC de ${record.name}`}
                    >
                        <ShieldCheck size={14} />
                        KYC
                    </Link>
                    {record.kycStatus !== 'exempt' && (
                        <button
                            className="btn btn-sm btn-success"
                            onClick={() => setAgencyToActivate(record)}
                            title="Activer l’agence"
                        >
                            Activer
                        </button>
                    )}
                    <button
                        className="btn btn-square btn-sm btn-ghost text-error"
                        onClick={() => handleDelete(record)}
                        title="Supprimer"
                        aria-label={`Supprimer ${record.name}`}
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            ),
        },
    ];

    // Handlers
    const handleAdd = () => {
        setSelectedAgency(null);
        setOwnerId('');
        setSelectedAddress(null);
        const modal = document.getElementById('agency_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (agency: Agency) => {
        setSelectedAgency(agency);
        setOwnerId(agency.ownerId);
        if (agency.address || agency.city) {
            setSelectedAddress({
                type: 'google_place',
                googlePlaceId: '',
                latitude: 0,
                longitude: 0,
                accuracy: 50,
                formattedAddress: agency.address,
                displayAddress: agency.address,
                isCustomDisplayAddress: true,
                city: agency.city,
            });
        } else {
            setSelectedAddress(null);
        }
        const modal = document.getElementById('agency_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (agency: Agency) => {
        setAgencyToDelete(agency);
    };

    const confirmDeleteAgency = () => {
        if (!agencyToDelete) {
            return;
        }

        deleteAgency(
            {
                resource: "agencies",
                id: agencyToDelete.id,
            },
            {
                onSuccess: () => {
                    setAgencyToDelete(null);
                    refetch();
                },
                onError: (error) => {
                    console.error('Erreur lors de la suppression:', error);
                    alert('Erreur lors de la suppression de l\'agence');
                },
            }
        );
    };

    const confirmActivateAgency = async () => {
        if (!agencyToActivate) {
            return;
        }

        setActivationPending(true);
        try {
            await axiosInstance.post(`${LOGISTICS_SERVICE_URL}/admin/agencies/${agencyToActivate.id}/exempt`, {});
            setAgencyToActivate(null);
            refetch();
        } catch (error) {
            console.error("Erreur lors de l'activation de l'agence:", error);
            alert("Erreur lors de l'activation B2B de l'agence");
        } finally {
            setActivationPending(false);
        }
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const address = selectedAddress?.displayAddress ?? (formData.get('address') as string) ?? '';
        const city = selectedAddress?.city ?? (formData.get('city') as string) ?? '';
        const { serviceCities: _removedServiceCities, ...metadataWithoutServiceCities } = (selectedAgency?.metadata ?? {}) as Record<string, unknown>;
        const agencyData = {
            ownerId: ownerId,
            name: formData.get('name') as string,
            description: formData.get('description') as string || undefined,
            phoneNumber: formData.get('phoneNumber') as string,
            email: formData.get('email') as string,
            address,
            city,
            licenseNumber: formData.get('licenseNumber') as string,
            isActive: formData.get('isActive') === 'true',
            metadata: metadataWithoutServiceCities,
        };

        if (selectedAgency) {
            // Mise à jour
            updateAgency(
                {
                    resource: "agencies",
                    id: selectedAgency.id,
                    values: agencyData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('agency_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la mise à jour:', error);
                        alert('Erreur lors de la mise à jour de l\'agence');
                    },
                }
            );
        } else {
            // Création
            createAgency(
                {
                    resource: "agencies",
                    values: agencyData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('agency_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la création:', error);
                        alert('Erreur lors de la création de l\'agence');
                    },
                }
            );
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">{t.agencies.title}</h1>
                    <div className="flex items-center gap-3">
                        <select
                            className="select select-bordered select-sm"
                            value={kycFilter}
                            onChange={(e) => setKycFilter((e.target.value as KycStatus) || '')}
                        >
                            <option value="">Tous les statuts KYC</option>
                            {KYC_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                    {status === 'exempt' ? 'Activée B2B' : KYC_STATUS_LABELS[status]}
                                </option>
                            ))}
                        </select>
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={handleAdd}
                        >
                            <Plus size={18} />
                            {t.agencies.createAgency}
                        </button>
                    </div>
                </div>

                {/* Tableau des agences */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<Agency>
                            columns={columns}
                            data={agencies}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucune agence trouvée"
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

            <ConfirmDialog
                open={!!agencyToDelete}
                title="Confirmer la suppression"
                message={
                    <>
                        L’agence <span className="font-semibold">{agencyToDelete?.name}</span> sera supprimée.
                        Cette action est destructive.
                    </>
                }
                confirmLabel="Supprimer l’agence"
                onCancel={() => setAgencyToDelete(null)}
                onConfirm={confirmDeleteAgency}
            />
            <ConfirmDialog
                open={!!agencyToActivate}
                title="Activer l’agence"
                message={
                    <>
                        L’agence <span className="font-semibold">{agencyToActivate?.name}</span> sera activée par décision admin, même sans contrat déposé.
                    </>
                }
                confirmLabel="Activer l’agence"
                confirmClassName="btn btn-success"
                busy={activationPending}
                onCancel={() => setAgencyToActivate(null)}
                onConfirm={confirmActivateAgency}
            />

            {/* Modal CRUD Agence */}
            <dialog id="agency_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">
                            {selectedAgency ? t.agencies.editAgency : t.agencies.createAgency}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-6">
                        {/* Section: Informations générales */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-base border-b pb-2">Informations générales</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="form-control w-full md:col-span-2">
                                    <label className="label">
                                        <span className="label-text">{t.agencies.name} *</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedAgency?.name || ''}
                                        placeholder="FINEX Transport"
                                        required
                                    />
                                </div>

                                <div className="form-control w-full md:col-span-2">
                                    <label className="label">
                                        <span className="label-text">{t.agencies.description}</span>
                                    </label>
                                    <textarea
                                        name="description"
                                        className="textarea textarea-bordered w-full"
                                        defaultValue={selectedAgency?.description || ''}
                                        placeholder="Description de l'agence"
                                        rows={2}
                                    />
                                </div>

                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text">{t.agencies.owner} *</span>
                                    </label>
                                    <ResourceSearchSelect<User>
                                        customFetchers={userSearchGetOneFetchers()}
                                        value={ownerId}
                                        onChange={(v) => setOwnerId(v ?? '')}
                                        placeholder="Rechercher un propriétaire..."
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
                                        isDisabled={!!selectedAgency}
                                    />
                                    {selectedAgency && (
                                        <label className="label">
                                            <span className="label-text-alt text-warning">
                                                Le propriétaire ne peut pas être modifié
                                            </span>
                                        </label>
                                    )}
                                </div>

                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text">{t.agencies.status} *</span>
                                    </label>
                                    <select
                                        name="isActive"
                                        className="select select-bordered w-full"
                                        defaultValue={selectedAgency?.isActive !== undefined ? selectedAgency.isActive.toString() : 'true'}
                                        required
                                    >
                                        <option value="true">{t.agencies.active}</option>
                                        <option value="false">{t.agencies.inactive}</option>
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
                                        <span className="label-text">{t.agencies.email} *</span>
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedAgency?.email || ''}
                                        placeholder="contact@finex.cm"
                                        required
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">{t.agencies.phoneNumber} *</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="phoneNumber"
                                        className="input input-bordered w-full"
                                        defaultValue={selectedAgency?.phoneNumber || ''}
                                        placeholder="+237 6XXXXXXXX"
                                        required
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
                                    label={t.agencies.address}
                                    required
                                    googleBaseUrl={GOOGLE_PROXY_BASE_URL}
                                    showLabel={false}
                                    className="w-full"
                                />
                            </div>
                            <p className="label text-base-content/60 text-sm">
                                La ville et l&apos;adresse sont renseignées automatiquement par le sélecteur et envoyées au backend.
                            </p>
                            <div className="form-control">
                                <label className="label">
                                        <span className="label-text">{t.agencies.licenseNumber} *</span>
                                </label>
                                <input
                                    type="text"
                                    name="licenseNumber"
                                    className="input input-bordered w-full"
                                    defaultValue={selectedAgency?.licenseNumber || ''}
                                    placeholder="TL-2024-0042"
                                    required
                                />
                            </div>
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {selectedAgency ? t.common.save : t.common.add}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('agency_modal') as HTMLDialogElement;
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

export default AgenciesPage;
