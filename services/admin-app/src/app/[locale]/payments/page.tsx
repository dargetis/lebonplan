// Version à copier
// src/app/[locale]/payments/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { TabFilter } from '@/components/ui/tab-filter';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Eye, ExternalLink, FileEdit } from 'lucide-react';
import { currentLocale } from '@/utils/i18n/config.type';

interface Payment {
    id: string;
    reference: string;
    amount: number;
    initiatedAt: string;
    receivedAt: string;
    status: string;
}

const PaymentsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

    // Filtres basés sur le statut de paiement
    const statusFilterOptions = [
        { key: 'all', label: t.payments.all },
        { key: 'successful', label: t.payments.successful },
        { key: 'pending', label: t.payments.inProgress },
        { key: 'failed', label: t.payments.failed },
    ];

    // Requête à l'API pour récupérer les paiements
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<Payment>({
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

    // Obtenir le badge de statut basé sur le statut de paiement
    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'successful': { className: 'badge-success', label: t.payments.successful },
            'pending': { className: 'badge-warning', label: t.payments.inProgress },
            'failed': { className: 'badge-error', label: t.payments.failed },
            'refunded': { className: 'badge-info', label: 'Remboursé' },
        };

        const { className, label } = statusMap[status] || statusMap.pending;

        return (
            <span className={`badge ${className}`}>
                {label}
            </span>
        );
    };

    // Définition des colonnes du tableau
    const columns: TableColumn<Payment>[] = [
        {
            key: 'reference',
            title: t.payments.reference,
            render: (record) => (
                <a
                    href={`/${currentLocale}/transactions?id=${record.reference.replace('TRANS-', '')}`}
                    className="link link-primary"
                >
                    {record.reference}
                </a>
            ),
        },
        {
            key: 'amount',
            title: t.payments.amount,
            render: (record) => `${record.amount.toLocaleString()} FCFA`,
        },
        {
            key: 'initiatedAt',
            title: t.payments.initiated,
            render: (record) => new Date(record.initiatedAt).toLocaleDateString(),
        },
        {
            key: 'receivedAt',
            title: t.payments.received,
            render: (record) => record.status === 'pending' ?
                '—' :
                new Date(record.receivedAt).toLocaleDateString(),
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
                        href={`/${currentLocale}/transactions?id=${record.reference.replace('TRANS-', '')}`}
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
    const handleView = (payment: Payment) => {
        setSelectedPayment(payment);

        // Ouvrir la modale de vue
        const modal = document.getElementById('view_payment_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (payment: Payment) => {
        setSelectedPayment(payment);

        // Ouvrir la modale d'édition
        const modal = document.getElementById('edit_payment_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleUpdateStatus = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const newStatus = formData.get('status') as string;

        if (selectedPayment && newStatus) {
            console.log(`Updating payment ${selectedPayment.id} status to: ${newStatus}`);
            // Ici, appel API pour mettre à jour le statut

            // Fermer la modale
            const modal = document.getElementById('edit_payment_modal') as HTMLDialogElement;
            if (modal) modal.close();

            // Rafraîchir les données
            refetch();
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
                        <Table<Payment>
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
            <dialog id="view_payment_modal" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg">Détails du paiement</h3>
                    {selectedPayment && (
                        <div className="py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold">ID</p>
                                    <p>{selectedPayment.id}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.reference}</p>
                                    <a
                                        href={`/${currentLocale}/transactions?id=${selectedPayment.reference.replace('TRANS-', '')}`}
                                        className="link link-primary"
                                    >
                                        {selectedPayment.reference}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.amount}</p>
                                    <p>{selectedPayment.amount.toLocaleString()} FCFA</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.initiated}</p>
                                    <p>{new Date(selectedPayment.initiatedAt).toLocaleString()}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.received}</p>
                                    <p>
                                        {selectedPayment.status === 'pending'
                                            ? 'En attente'
                                            : new Date(selectedPayment.receivedAt).toLocaleString()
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
                                        <span className="text-xl">M</span>
                                    </div>
                                </div>
                                <div>
                                    <p className="font-medium">Mobile Money</p>
                                    <p className="text-sm text-gray-500">+237 **** 1234</p>
                                </div>
                            </div>

                            <div className="mt-4">
                                <p className="font-semibold">Numéro de transaction</p>
                                <p className="mt-1 font-mono">MM{Math.floor(Math.random() * 10000000000).toString().padStart(10, '0')}</p>
                            </div>
                        </div>
                    )}
                    <div className="modal-action">
                        <form method="dialog">
                            <button className="btn">{t.common.cancel}</button>
                        </form>
                    </div>
                </div>
            </dialog>

            {/* Modale d'édition du statut */}
            <dialog id="edit_payment_modal" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg">Modifier le statut du paiement</h3>
                    {selectedPayment && (
                        <form onSubmit={handleUpdateStatus} className="py-4">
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
                                    className="select select-bordered"
                                    defaultValue={selectedPayment.status}
                                >
                                    <option value="pending">{t.payments.inProgress}</option>
                                    <option value="successful">{t.payments.successful}</option>
                                    <option value="failed">{t.payments.failed}</option>
                                    <option value="refunded">Remboursé</option>
                                </select>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text">Commentaire (optionnel)</span>
                                </label>
                                <textarea
                                    name="comment"
                                    className="textarea textarea-bordered"
                                    placeholder="Commentaire sur le changement de statut"
                                ></textarea>
                            </div>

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
                        </form>
                    )}
                </div>
            </dialog>
        </MainLayout>
    );
};

export default PaymentsPage;