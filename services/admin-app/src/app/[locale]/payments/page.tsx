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
import { getCurrencyDisplayLabel } from '@/utils/currency-display';

const PaymentsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null);

    const statusFilterOptions = [
        { key: 'all', label: t.payments.all },
        { key: 'completed', label: t.payments.successful },
        { key: 'pending', label: t.payments.inProgress },
        { key: 'processing', label: 'En traitement' },
        { key: 'failed', label: t.payments.failed },
        { key: 'cancelled', label: 'Annulé' },
    ];

    const { result: data, query: { isLoading, refetch } } = useList<PaymentResponse>({
        resource: "payments",
        pagination: { currentPage: page, pageSize },
        filters: activeFilter !== 'all' ? [{ field: 'status', operator: 'eq', value: activeFilter }] : [],
    });

    useEffect(() => { refetch(); }, [activeFilter, refetch]);

    const getStatusBadge = (status: PaymentStatus | string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'completed': { className: 'badge-success', label: t.payments.successful },
            'pending': { className: 'badge-warning', label: t.payments.inProgress },
            'processing': { className: 'badge-info', label: 'En traitement' },
            'failed': { className: 'badge-error', label: t.payments.failed },
            'cancelled': { className: 'badge-ghost', label: 'Annulé' },
        };
        const { className, label } = statusMap[status] || statusMap.pending;
        return <span className={`badge ${className}`}>{label}</span>;
    };

    const methodLabel = (method: string) => {
        const map: Record<string, string> = { orange_money: 'Orange Money', mtn_momo: 'MTN MoMo' };
        return map[method] || method;
    };

    const formatDate = (d: Date | string) => {
        const date = d instanceof Date ? d : new Date(d);
        return date.toLocaleString();
    };

    const columns: TableColumn<PaymentResponse>[] = [
        {
            key: 'reference',
            title: t.payments.reference,
            render: (record) => (
                <a href={`/${locale}/commandes?id=${record.orderId}`} className="link link-primary">
                    {record.reference}
                </a>
            ),
        },
        {
            key: 'amount',
            title: t.payments.amount,
            render: (record) => `${(record.amount / 100).toLocaleString()} ${getCurrencyDisplayLabel(record.currency)}`,
        },
        {
            key: 'paymentMethod',
            title: 'Méthode',
            render: (record) => (
                <div>
                    <div>{methodLabel(record.paymentMethod)}</div>
                    {record.phoneNumber && (
                        <div className="text-xs text-gray-500">{record.phoneNumber}</div>
                    )}
                </div>
            ),
        },
        {
            key: 'attemptCount',
            title: 'Tentatives',
            render: (record) => (
                <span className={`badge badge-sm ${(record.attemptCount ?? 0) > 1 ? 'badge-warning' : 'badge-ghost'}`}>
                    {record.attemptCount ?? 1}
                </span>
            ),
        },
        {
            key: 'createdAt',
            title: t.payments.initiated,
            render: (record) => {
                const date = record.createdAt instanceof Date ? record.createdAt : new Date(record.createdAt);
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
                    <button className="btn btn-square btn-sm btn-ghost" onClick={() => handleView(record)}>
                        <Eye size={18} />
                    </button>
                    <button className="btn btn-square btn-sm btn-ghost" onClick={() => handleEdit(record)}>
                        <FileEdit size={18} />
                    </button>
                    <a href={`/${locale}/commandes?id=${record.orderId}`} className="btn btn-square btn-sm btn-ghost">
                        <ExternalLink size={18} />
                    </a>
                </div>
            ),
        },
    ];

    const handleView = (payment: PaymentResponse) => {
        setSelectedPayment(payment);
        (document.getElementById('view_payment_modal') as HTMLDialogElement)?.showModal();
    };

    const handleEdit = (payment: PaymentResponse) => {
        setSelectedPayment(payment);
        (document.getElementById('edit_payment_modal') as HTMLDialogElement)?.showModal();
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
                        (document.getElementById('edit_payment_modal') as HTMLDialogElement)?.close();
                        refetch();
                    },
                    onError: (error: any) => {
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
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{t.payments.title}</h1>
                        <p className="text-sm text-gray-600 mt-1">Gérer tous les paiements de la plateforme</p>
                    </div>
                </div>

                {/* Filtres et recherche */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <TabFilter options={statusFilterOptions} value={activeFilter} onChange={setActiveFilter} />
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={() => {}}
                        placeholder={t.common.search}
                        className="md:justify-self-end"
                    />
                </div>

                {/* Tableau */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<PaymentResponse>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun paiement trouvé"
                        />
                        <div className="p-4">
                            <Pagination current={page} total={data?.total || 0} pageSize={pageSize} onChange={setPage} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Modale de visualisation */}
            <dialog id="view_payment_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-2xl">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Détails du paiement</h3>
                        <button
                            type="button"
                            className="btn btn-sm btn-circle btn-ghost"
                            onClick={() => (document.getElementById('view_payment_modal') as HTMLDialogElement)?.close()}
                        >✕</button>
                    </div>

                    {selectedPayment && (
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-6">

                            {/* Section Informations générales */}
                            <div className="space-y-3">
                                <h4 className="font-semibold text-base border-b pb-2">Informations générales</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">ID</p>
                                        <p className="font-mono text-sm">{selectedPayment.id}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">{t.payments.reference}</p>
                                        <p className="font-semibold">{selectedPayment.reference}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Commande</p>
                                        <a href={`/${locale}/commandes?id=${selectedPayment.orderId}`} className="link link-primary text-sm">
                                            {selectedPayment.orderId}
                                        </a>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">{t.payments.amount}</p>
                                        <p className="font-semibold text-lg">{(selectedPayment.amount / 100).toLocaleString()} {getCurrencyDisplayLabel(selectedPayment.currency)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Méthode</p>
                                        <p>{methodLabel(selectedPayment.paymentMethod)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Utilisateur</p>
                                        <p className="font-mono text-sm">{selectedPayment.userId}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Section Transaction */}
                            <div className="space-y-3">
                                <h4 className="font-semibold text-base border-b pb-2">Détails de la transaction</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    {selectedPayment.phoneNumber && (
                                        <div>
                                            <p className="text-xs text-gray-500 uppercase tracking-wide">Téléphone</p>
                                            <p>{selectedPayment.phoneNumber}</p>
                                        </div>
                                    )}
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Tentatives</p>
                                        <span className={`badge ${(selectedPayment.attemptCount ?? 0) > 1 ? 'badge-warning' : 'badge-ghost'}`}>
                                            {selectedPayment.attemptCount ?? 1}
                                        </span>
                                    </div>
                                    {selectedPayment.externalPaymentId && (
                                        <div className="col-span-2">
                                            <p className="text-xs text-gray-500 uppercase tracking-wide">ID Transaction externe</p>
                                            <p className="font-mono text-sm break-all">{selectedPayment.externalPaymentId}</p>
                                        </div>
                                    )}
                                    {!!selectedPayment.metadata?.payToken && (
                                        <div className="col-span-2">
                                            <p className="text-xs text-gray-500 uppercase tracking-wide">Pay Token (Orange)</p>
                                            <p className="font-mono text-sm break-all">{String(selectedPayment.metadata.payToken)}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Section Statut */}
                            <div className="space-y-3">
                                <h4 className="font-semibold text-base border-b pb-2">Statut</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Statut actuel</p>
                                        <div className="mt-1">{getStatusBadge(selectedPayment.status)}</div>
                                    </div>
                                    {selectedPayment.description && (
                                        <div className="col-span-2">
                                            <p className="text-xs text-gray-500 uppercase tracking-wide">Description</p>
                                            <p className="text-sm mt-1">{selectedPayment.description}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Section Dates */}
                            <div className="space-y-3">
                                <h4 className="font-semibold text-base border-b pb-2">Dates</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">{t.payments.initiated}</p>
                                        <p className="text-sm">{formatDate(selectedPayment.createdAt)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Dernière mise à jour</p>
                                        <p className="text-sm">
                                            {selectedPayment.status === 'pending' || selectedPayment.status === 'processing'
                                                ? '—'
                                                : formatDate(selectedPayment.updatedAt)
                                            }
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex-none border-t border-base-300 px-6 py-4">
                        <form method="dialog">
                            <button className="btn">{t.common.cancel}</button>
                        </form>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop"><button>close</button></form>
            </dialog>

            {/* Modale d'édition du statut */}
            <dialog id="edit_payment_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Modifier le statut du paiement</h3>
                        <button
                            type="button"
                            className="btn btn-sm btn-circle btn-ghost"
                            onClick={() => (document.getElementById('edit_payment_modal') as HTMLDialogElement)?.close()}
                        >✕</button>
                    </div>

                    {selectedPayment && (
                        <form onSubmit={handleUpdateStatus} className="contents">
                            <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-4">

                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text">Statut actuel</span>
                                    </label>
                                    <div>{getStatusBadge(selectedPayment.status)}</div>
                                </div>

                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text">Nouveau statut</span>
                                    </label>
                                    <select name="status" className="select select-bordered w-full" defaultValue={selectedPayment.status}>
                                        <option value="pending">{t.payments.inProgress}</option>
                                        <option value="processing">En traitement</option>
                                        <option value="completed">{t.payments.successful}</option>
                                        <option value="failed">{t.payments.failed}</option>
                                        <option value="cancelled">Annulé</option>
                                    </select>
                                </div>

                                <div className="form-control w-full">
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

                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text text-sm">Commentaire (optionnel)</span>
                                    </label>
                                    <textarea
                                        name="comment"
                                        className="textarea textarea-bordered w-full text-sm"
                                        placeholder="Ajouter un commentaire sur le changement de statut..."
                                        rows={3}
                                    />
                                    <label className="label">
                                        <span className="label-text-alt text-xs opacity-60">
                                            Le commentaire sera ajouté à la description avec un horodatage
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div className="flex-none border-t border-base-300 px-6 py-4">
                                <div className="modal-action">
                                    <button type="submit" className="btn btn-primary">{t.common.save}</button>
                                    <button
                                        type="button"
                                        className="btn btn-ghost"
                                        onClick={() => (document.getElementById('edit_payment_modal') as HTMLDialogElement)?.close()}
                                    >
                                        {t.common.cancel}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
                <form method="dialog" className="modal-backdrop"><button>close</button></form>
            </dialog>
        </MainLayout>
    );
};

export default PaymentsPage;
