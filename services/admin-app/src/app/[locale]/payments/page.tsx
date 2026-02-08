// Version à copier
// src/app/[locale]/payments/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { TabFilter } from '@/components/ui/tab-filter';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Eye, ExternalLink, FileEdit } from 'lucide-react';
import { PaymentResponse, PaymentStatus } from '@/models';
import { PAYMENTS_SERVICE_URL } from '@/config/services';

const PaymentsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null);

    // Filtres basés sur le statut de paiement (correspond aux statuts backend)
    const statusFilterOptions = [
        { key: 'all', label: t.payments.all },
        { key: 'completed', label: t.payments.successful }, // 'completed' = 'successful' dans le backend
        { key: 'pending', label: t.payments.inProgress },
        { key: 'processing', label: 'En traitement' },
        { key: 'failed', label: t.payments.failed },
        { key: 'cancelled', label: 'Annulé' },
    ];

    // Requête à l'API pour récupérer les paiements
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<PaymentResponse>({
        resource: "payments",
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

    // Obtenir le badge de statut basé sur le statut de paiement (correspond aux statuts backend)
    const getStatusBadge = (status: PaymentStatus | string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'completed': { className: 'badge-success', label: t.payments.successful },
            'pending': { className: 'badge-warning', label: t.payments.inProgress },
            'processing': { className: 'badge-info', label: 'En traitement' },
            'failed': { className: 'badge-error', label: t.payments.failed },
            'cancelled': { className: 'badge-ghost', label: 'Annulé' },
        };

        const { className, label } = statusMap[status] || statusMap.pending;

        return (
            <span className={`badge ${className}`}>
                {label}
            </span>
        );
    };

    // Définition des colonnes du tableau
    const columns: TableColumn<PaymentResponse>[] = [
        {
            key: 'reference',
            title: t.payments.reference,
            render: (record) => (
                <a
                    href={`/${locale}/commandes?id=${record.orderId}`}
                    className="link link-primary"
                >
                    {record.reference}
                </a>
            ),
        },
        {
            key: 'amount',
            title: t.payments.amount,
            render: (record) => `${(record.amount / 100).toLocaleString()} ${record.currency || 'FCFA'}`,
        },
        {
            key: 'paymentMethod',
            title: 'Méthode',
            render: (record) => {
                const methodMap: Record<string, string> = {
                    'orange_money': 'Orange Money',
                    'mtn_momo': 'MTN MoMo',
                };
                return methodMap[record.paymentMethod] || record.paymentMethod;
            },
        },
        {
            key: 'createdAt',
            title: t.payments.initiated,
            render: (record) => {
                const date = record.createdAt instanceof Date
                    ? record.createdAt
                    : new Date(record.createdAt);
                return date.toLocaleDateString();
            },
        },
        {
            key: 'updatedAt',
            title: t.payments.received,
            render: (record) => {
                if (record.status === 'pending' || record.status === 'processing') {
                    return '—';
                }
                const date = record.updatedAt instanceof Date
                    ? record.updatedAt
                    : new Date(record.updatedAt);
                return date.toLocaleDateString();
            },
        },
        {
            key: 'status',
            title: t.payments.status,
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
                        <FileEdit size={18} />
                    </button>
                    <a
                        href={`/${locale}/commandes?id=${record.orderId}`}
                        className="btn btn-square btn-sm btn-ghost"
                    >
                        <ExternalLink size={18} />
                    </a>
                </div>
            ),
        },
    ];

    // Fonction de recherche
    const handleSearch = () => {
        console.log("Searching for:", searchText);
    };

    // Fonctions de gestion des paiements
    const handleView = (payment: PaymentResponse) => {
        setSelectedPayment(payment);

        // Ouvrir la modale de vue
        const modal = document.getElementById('view_payment_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (payment: PaymentResponse) => {
        setSelectedPayment(payment);

        // Ouvrir la modale d'édition
        const modal = document.getElementById('edit_payment_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const { mutate: updatePaymentStatus } = useCustomMutation();

    const handleUpdateStatus = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const newStatus = formData.get('status') as string;
        const comment = formData.get('comment') as string;
        const externalPaymentId = formData.get('externalPaymentId') as string;

        if (selectedPayment && newStatus) {
            updatePaymentStatus(
                {
                    url: `${PAYMENTS_SERVICE_URL}/admin/payments/${selectedPayment.id}/status`,
                    method: 'patch',
                    values: {
                        status: newStatus,
                        comment: comment || undefined,
                        externalPaymentId: externalPaymentId || undefined,
                    },
                },
                {
                    onSuccess: () => {
                        // Fermer la modale
                        const modal = document.getElementById('edit_payment_modal') as HTMLDialogElement;
                        if (modal) modal.close();

                        // Rafraîchir les données
                        refetch();
                    },
                    onError: (error: any) => {
                        // Les erreurs 401 seront gérées par l'intercepteur axios
                        if (!error.is401Error) {
                            console.error('Failed to update payment status:', error);
                            alert('Erreur lors de la mise à jour du statut');
                        }
                    },
                }
            );
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <h1 className="text-2xl font-bold">{t.payments.title}</h1>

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

                {/* Tableau des paiements */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<PaymentResponse>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun paiement trouvé"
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

            {/* Modale de visualisation */}
            <dialog id="view_payment_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Détails du paiement</h3>
                    </div>
                    {selectedPayment && (
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                        <div className="py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold">ID</p>
                                    <p>{selectedPayment.id}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.reference}</p>
                                    <a
                                        href={`/${locale}/commandes?id=${selectedPayment.orderId}`}
                                        className="link link-primary"
                                    >
                                        {selectedPayment.reference}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Commande</p>
                                    <a
                                        href={`/${locale}/commandes?id=${selectedPayment.orderId}`}
                                        className="link link-primary"
                                    >
                                        {selectedPayment.orderId}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.amount}</p>
                                    <p>{(selectedPayment.amount / 100).toLocaleString()} {selectedPayment.currency || 'FCFA'}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Méthode</p>
                                    <p>
                                        {selectedPayment.paymentMethod === 'orange_money'
                                            ? 'Orange Money'
                                            : selectedPayment.paymentMethod === 'mtn_momo'
                                                ? 'MTN MoMo'
                                                : selectedPayment.paymentMethod}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.initiated}</p>
                                    <p>{
                                        (() => {
                                            const date = selectedPayment.createdAt instanceof Date
                                                ? selectedPayment.createdAt
                                                : new Date(selectedPayment.createdAt);
                                            return date.toLocaleString();
                                        })()
                                    }</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.received}</p>
                                    <p>
                                        {selectedPayment.status === 'pending' || selectedPayment.status === 'processing'
                                            ? 'En attente'
                                            : (() => {
                                                const date = selectedPayment.updatedAt instanceof Date
                                                    ? selectedPayment.updatedAt
                                                    : new Date(selectedPayment.updatedAt);
                                                return date.toLocaleString();
                                            })()
                                        }
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.status}</p>
                                    <p>{getStatusBadge(selectedPayment.status)}</p>
                                </div>
                            </div>

                            <div className="divider"></div>

                            <h4 className="font-semibold">Méthode de paiement</h4>
                            <div className="flex items-center mt-2 p-3 bg-base-200 rounded-md">
                                <div className="avatar placeholder mr-3">
                                    <div className="bg-neutral text-neutral-content w-12 rounded">
                                        <span className="text-xl">
                                            {selectedPayment.paymentMethod === 'orange_money' ? 'O' : 'M'}
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <p className="font-medium">
                                        {selectedPayment.paymentMethod === 'orange_money'
                                            ? 'Orange Money'
                                            : selectedPayment.paymentMethod === 'mtn_momo'
                                                ? 'MTN MoMo'
                                                : selectedPayment.paymentMethod}
                                    </p>
                                    {selectedPayment.externalPaymentId && (
                                        <p className="text-sm text-gray-500">{selectedPayment.externalPaymentId}</p>
                                    )}
                                </div>
                            </div>

                            {selectedPayment.externalPaymentId && (
                                <div className="mt-4">
                                    <p className="font-semibold">ID Transaction externe</p>
                                    <p className="mt-1 font-mono">{selectedPayment.externalPaymentId}</p>
                                </div>
                            )}

                            {selectedPayment.description && (
                                <div className="mt-4">
                                    <p className="font-semibold">Description</p>
                                    <p className="mt-1">{selectedPayment.description}</p>
                                </div>
                            )}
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

            {/* Modale d'édition du statut */}
            <dialog id="edit_payment_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Modifier le statut du paiement</h3>
                    </div>
                    {selectedPayment && (
                        <form onSubmit={handleUpdateStatus} className="contents">
                            <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Statut actuel</span>
                                </label>
                                <div>{getStatusBadge(selectedPayment.status)}</div>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text">Nouveau statut</span>
                                </label>
                                <select
                                    name="status"
                                    className="select select-bordered w-full"
                                    defaultValue={selectedPayment.status}
                                >
                                    <option value="pending">{t.payments.inProgress}</option>
                                    <option value="processing">En traitement</option>
                                    <option value="completed">{t.payments.successful}</option>
                                    <option value="failed">{t.payments.failed}</option>
                                    <option value="cancelled">Annulé</option>
                                </select>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text">ID Paiement Externe (optionnel)</span>
                                </label>
                                <input
                                    type="text"
                                    name="externalPaymentId"
                                    className="input input-bordered w-full"
                                    placeholder="Ex: YNOTE-123456789"
                                    defaultValue={selectedPayment.externalPaymentId || ''}
                                />
                                <label className="label">
                                    <span className="label-text-alt text-xs opacity-60">
                                        Identifiant du paiement dans le système externe (Y-Note, etc.)
                                    </span>
                                </label>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text text-sm">Commentaire (optionnel)</span>
                                </label>
                                <textarea
                                    name="comment"
                                    className="textarea textarea-bordered text-sm w-full"
                                    placeholder="Ajouter un commentaire sur le changement de statut..."
                                    rows={3}
                                ></textarea>
                                <label className="label">
                                    <span className="label-text-alt text-xs opacity-60">
                                        Le commentaire sera ajouté à la description du paiement avec un horodatage
                                    </span>
                                </label>
                            </div>
                            </div>

                            <div className="flex-none border-t border-base-300 px-6 py-4">
                                <div className="modal-action">
                                    <button type="submit" className="btn btn-primary">
                                        {t.common.save}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ghost"
                                        onClick={() => {
                                            const modal = document.getElementById('edit_payment_modal') as HTMLDialogElement;
                                            if (modal) modal.close();
                                        }}
                                    >
                                        {t.common.cancel}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </dialog>
        </MainLayout>
    );
};

export default PaymentsPage;