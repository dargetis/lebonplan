// Version à copier
// src/app/[locale]/transactions/page.tsx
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
import { Eye, FileEdit, ExternalLink } from 'lucide-react';
import { currentLocale } from '@/utils/i18n/config.type';

interface Transaction {
    id: string;
    announcementId: string;
    announcementRef: string;
    vendorId: number;
    vendorName: string;
    buyerId: number;
    buyerName: string;
    status: string;
    amount: number;
    startDate: string;
}

const TransactionsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

    // Filtres basés sur le statut de transaction
    const statusFilterOptions = [
        { key: 'all', label: t.transactions.all },
        { key: 'in_progress', label: t.transactions.inProgress },
        { key: 'in_delivery', label: t.transactions.inDelivery },
        { key: 'completed', label: t.transactions.completed },
        { key: 'canceled', label: t.transactions.canceled },
    ];

    // Requête à l'API pour récupérer les transactions
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<Transaction>({
        resource: "transactions",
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

    // Obtenir le badge de statut basé sur le statut de transaction
    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { className: string, label: string }> = {
            'pending': { className: 'badge-warning', label: 'En attente' },
            'in_progress': { className: 'badge-info', label: t.transactions.inProgress },
            'in_delivery': { className: 'badge-primary', label: t.transactions.inDelivery },
            'completed': { className: 'badge-success', label: t.transactions.completed },
            'canceled': { className: 'badge-error', label: t.transactions.canceled },
        };

        const { className, label } = statusMap[status] || statusMap.pending;

        return (
            <span className={`badge ${className}`}>
                {label}
            </span>
        );
    };

    // Définition des colonnes du tableau
    const columns: TableColumn<Transaction>[] = [
        {
            key: 'id',
            title: t.transactions.reference,
            render: (record) => record.id,
        },
        {
            key: 'announcementRef',
            title: t.transactions.announcement,
            render: (record) => (
                <a
                    href={`/${currentLocale}/announcements?id=${record.announcementId}`}
                    className="link link-primary"
                >
                    {record.announcementRef}
                </a>
            ),
        },
        {
            key: 'vendorName',
            title: t.transactions.vendor,
            render: (record) => (
                <a
                    href={`/${currentLocale}/users?id=${record.vendorId}`}
                    className="link"
                >
                    {record.vendorName}
                </a>
            ),
        },
        {
            key: 'buyerName',
            title: t.transactions.buyer,
            render: (record) => (
                <a
                    href={`/${currentLocale}/users?id=${record.buyerId}`}
                    className="link"
                >
                    {record.buyerName}
                </a>
            ),
        },
        {
            key: 'amount',
            title: t.payments.amount,
            render: (record) => `${record.amount.toLocaleString()} FCFA`,
        },
        {
            key: 'startDate',
            title: t.transactions.started,
            render: (record) => new Date(record.startDate).toLocaleDateString(),
        },
        {
            key: 'status',
            title: t.transactions.status,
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
                        href={`/${currentLocale}/deliveries?transactionId=${record.id}`}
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

    // Fonctions de gestion des transactions
    const handleView = (transaction: Transaction) => {
        setSelectedTransaction(transaction);

        // Ouvrir la modale de vue
        const modal = document.getElementById('view_transaction_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (transaction: Transaction) => {
        setSelectedTransaction(transaction);

        // Ouvrir la modale d'édition
        const modal = document.getElementById('edit_transaction_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleUpdateStatus = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const newStatus = formData.get('status') as string;

        if (selectedTransaction && newStatus) {
            console.log(`Updating transaction ${selectedTransaction.id} status to: ${newStatus}`);
            // Ici, appel API pour mettre à jour le statut

            // Fermer la modale
            const modal = document.getElementById('edit_transaction_modal') as HTMLDialogElement;
            if (modal) modal.close();

            // Rafraîchir les données
            refetch();
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <h1 className="text-2xl font-bold">{t.transactions.title}</h1>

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

                {/* Tableau des transactions */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<Transaction>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucune transaction trouvée"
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
            <dialog id="view_transaction_modal" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg">Détails de la transaction</h3>
                    {selectedTransaction && (
                        <div className="py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold">{t.transactions.reference}</p>
                                    <p>{selectedTransaction.id}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.transactions.announcement}</p>
                                    <a
                                        href={`/${currentLocale}/announcements?id=${selectedTransaction.announcementId}`}
                                        className="link link-primary"
                                    >
                                        {selectedTransaction.announcementRef}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.transactions.vendor}</p>
                                    <p>{selectedTransaction.vendorName}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.transactions.buyer}</p>
                                    <p>{selectedTransaction.buyerName}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.payments.amount}</p>
                                    <p>{selectedTransaction.amount.toLocaleString()} FCFA</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.transactions.started}</p>
                                    <p>{new Date(selectedTransaction.startDate).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">{t.transactions.status}</p>
                                    <p>{getStatusBadge(selectedTransaction.status)}</p>
                                </div>
                            </div>

                            <div className="divider"></div>

                            <h4 className="font-semibold">Suivi de la transaction</h4>
                            <ul className="steps steps-vertical">
                                <li className="step step-primary">Transaction initiée</li>
                                <li className={`step ${['in_progress', 'in_delivery', 'completed'].includes(selectedTransaction.status) ? 'step-primary' : ''}`}>
                                    Paiement confirmé
                                </li>
                                <li className={`step ${['in_delivery', 'completed'].includes(selectedTransaction.status) ? 'step-primary' : ''}`}>
                                    En cours de livraison
                                </li>
                                <li className={`step ${['completed'].includes(selectedTransaction.status) ? 'step-primary' : ''}`}>
                                    Transaction terminée
                                </li>
                                {selectedTransaction.status === 'canceled' && (
                                    <li className="step step-error">Transaction annulée</li>
                                )}
                            </ul>

                            <div className="flex justify-between mt-4">
                                <a
                                    href={`/${currentLocale}/payments?transactionId=${selectedTransaction.id}`}
                                    className="btn btn-sm btn-outline"
                                >
                                    Voir les paiements
                                </a>
                                <a
                                    href={`/${currentLocale}/deliveries?transactionId=${selectedTransaction.id}`}
                                    className="btn btn-sm btn-outline"
                                >
                                    Voir les livraisons
                                </a>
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
            <dialog id="edit_transaction_modal" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg">Modifier le statut de la transaction</h3>
                    {selectedTransaction && (
                        <form onSubmit={handleUpdateStatus} className="py-4">
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Statut actuel</span>
                                </label>
                                <div>{getStatusBadge(selectedTransaction.status)}</div>
                            </div>

                            <div className="form-control mt-4">
                                <label className="label">
                                    <span className="label-text">Nouveau statut</span>
                                </label>
                                <select
                                    name="status"
                                    className="select select-bordered"
                                    defaultValue={selectedTransaction.status}
                                >
                                    <option value="pending">En attente</option>
                                    <option value="in_progress">{t.transactions.inProgress}</option>
                                    <option value="in_delivery">{t.transactions.inDelivery}</option>
                                    <option value="completed">{t.transactions.completed}</option>
                                    <option value="canceled">{t.transactions.canceled}</option>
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
                                        const modal = document.getElementById('edit_transaction_modal') as HTMLDialogElement;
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

export default TransactionsPage;