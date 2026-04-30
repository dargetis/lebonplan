"use client";

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useCustom } from '@refinedev/core';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import { MainLayout } from '@/components/layout/main-layout';
import { ESCROW_SALES_SERVICE_URL } from '@/config/services';
import { translations } from '@/utils/i18n';

type DisputeStatus = 'OPEN' | 'MODERATOR_REQUESTED' | 'RESOLVED_REFUND' | 'RESOLVED_NORMAL';

interface DisputeListItem {
    id: string;
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    status: DisputeStatus;
    description: string;
    moderatorRequestedAt: string | null;
    resolvedAt: string | null;
    resolution: string | null;
    createdAt: string;
    updatedAt: string;
}

interface DisputeListResponse {
    items: DisputeListItem[];
    total: number;
    page: number;
    limit: number;
}

const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
    OPEN: 'Ouvert',
    MODERATOR_REQUESTED: 'Modérateur demandé',
    RESOLVED_REFUND: 'Résolu — remboursé',
    RESOLVED_NORMAL: 'Résolu — normal',
};

const DISPUTE_STATUS_BADGES: Record<DisputeStatus, string> = {
    OPEN: 'badge-warning',
    MODERATOR_REQUESTED: 'badge-info',
    RESOLVED_REFUND: 'badge-success',
    RESOLVED_NORMAL: 'badge-success',
};

const RESOLUTION_LABELS: Record<string, string> = {
    REFUND: 'Remboursement total',
    PARTIAL_REFUND: 'Remboursement partiel',
    NORMAL: 'Paiement vendeur',
};

function formatDate(value?: string | null) {
    if (!value) return '—';
    return new Date(value).toLocaleString('fr-FR');
}

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
    { value: '', label: 'Tous les statuts' },
    { value: 'OPEN', label: 'Ouvert' },
    { value: 'MODERATOR_REQUESTED', label: 'Modérateur demandé' },
    { value: 'RESOLVED_REFUND', label: 'Résolu — remboursé' },
    { value: 'RESOLVED_NORMAL', label: 'Résolu — normal' },
];

export default function DisputesPage() {
    const { locale = 'fr' } = useParams<{ locale: string }>();
    const t = translations[locale as 'fr' | 'en'];

    const [status, setStatus] = useState('');
    const [buyerId, setBuyerId] = useState('');
    const [sellerId, setSellerId] = useState('');
    const [orderId, setOrderId] = useState('');
    const [page, setPage] = useState(1);
    const limit = 20;

    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) qs.set('status', status);
    if (buyerId.trim()) qs.set('buyerId', buyerId.trim());
    if (sellerId.trim()) qs.set('sellerId', sellerId.trim());
    if (orderId.trim()) qs.set('orderId', orderId.trim());

    const { result, query } = useCustom<DisputeListResponse>({
        url: `${ESCROW_SALES_SERVICE_URL}/admin/disputes?${qs.toString()}`,
        method: 'get',
    });

    const data = result.data as DisputeListResponse | undefined;
    const totalPages = data ? Math.ceil(data.total / limit) : 1;

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div>
                    <h1 className="text-2xl font-bold">Litiges</h1>
                    <p className="text-sm text-gray-600 mt-1">
                        Gestion des litiges ouverts par les acheteurs sur leurs escrows.
                    </p>
                </div>

                {/* Filtres */}
                <div className="card bg-base-100 shadow-sm">
                    <div className="card-body py-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                            <div>
                                <label className="label py-1">
                                    <span className="label-text text-xs">Statut</span>
                                </label>
                                <select
                                    className="select select-bordered select-sm w-full"
                                    value={status}
                                    onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                                >
                                    {STATUS_OPTIONS.map((o) => (
                                        <option key={o.value} value={o.value}>{o.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="label py-1">
                                    <span className="label-text text-xs">ID Commande</span>
                                </label>
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full font-mono"
                                    placeholder="orderId..."
                                    value={orderId}
                                    onChange={(e) => { setOrderId(e.target.value); setPage(1); }}
                                />
                            </div>
                            <div>
                                <label className="label py-1">
                                    <span className="label-text text-xs">ID Acheteur</span>
                                </label>
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full font-mono"
                                    placeholder="buyerId..."
                                    value={buyerId}
                                    onChange={(e) => { setBuyerId(e.target.value); setPage(1); }}
                                />
                            </div>
                            <div>
                                <label className="label py-1">
                                    <span className="label-text text-xs">ID Vendeur</span>
                                </label>
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full font-mono"
                                    placeholder="sellerId..."
                                    value={sellerId}
                                    onChange={(e) => { setSellerId(e.target.value); setPage(1); }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        {query.isLoading ? (
                            <div className="flex items-center justify-center p-8">
                                <span className="loading loading-spinner loading-md" />
                                <span className="ml-3 text-sm text-gray-500">Chargement…</span>
                            </div>
                        ) : query.isError || !data ? (
                            <div className="alert alert-error m-4">
                                <span>Impossible de charger les litiges.</span>
                            </div>
                        ) : data.items.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-12 text-gray-400">
                                <p className="text-lg font-medium">Aucun litige trouvé</p>
                                <p className="text-sm mt-1">Modifiez les filtres pour élargir la recherche.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="table table-zebra">
                                    <thead>
                                        <tr>
                                            <th>ID Litige</th>
                                            <th>Commande</th>
                                            <th>Acheteur</th>
                                            <th>Vendeur</th>
                                            <th>Statut</th>
                                            <th>Résolution</th>
                                            <th>Ouvert le</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.items.map((dispute) => (
                                            <tr key={dispute.id}>
                                                <td>
                                                    <span className="font-mono text-xs">{dispute.id.slice(0, 8)}…</span>
                                                </td>
                                                <td>
                                                    <Link
                                                        href={`/${locale}/commandes/detail?id=${dispute.orderId}`}
                                                        className="link link-primary font-mono text-xs"
                                                    >
                                                        {dispute.orderId.slice(0, 8)}…
                                                    </Link>
                                                </td>
                                                <td>
                                                    <Link
                                                        href={`/${locale}/users?id=${dispute.buyerId}`}
                                                        className="link link-primary font-mono text-xs"
                                                    >
                                                        {dispute.buyerId.slice(0, 8)}…
                                                    </Link>
                                                </td>
                                                <td>
                                                    <Link
                                                        href={`/${locale}/users?id=${dispute.sellerId}`}
                                                        className="link link-primary font-mono text-xs"
                                                    >
                                                        {dispute.sellerId.slice(0, 8)}…
                                                    </Link>
                                                </td>
                                                <td>
                                                    <span className={`badge badge-sm ${DISPUTE_STATUS_BADGES[dispute.status] ?? 'badge-ghost'}`}>
                                                        {DISPUTE_STATUS_LABELS[dispute.status] ?? dispute.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    {dispute.resolution
                                                        ? <span className="text-xs">{RESOLUTION_LABELS[dispute.resolution] ?? dispute.resolution}</span>
                                                        : <span className="text-xs text-gray-400">—</span>
                                                    }
                                                </td>
                                                <td>
                                                    <span className="text-xs">{formatDate(dispute.createdAt)}</span>
                                                </td>
                                                <td>
                                                    <Link
                                                        href={`/${locale}/disputes/detail?id=${dispute.id}`}
                                                        className="btn btn-ghost btn-xs"
                                                        title="Voir le détail"
                                                    >
                                                        <Eye size={14} />
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                {/* Pagination */}
                {data && data.total > limit && (
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                            {data.total} litige{data.total > 1 ? 's' : ''} au total
                        </span>
                        <div className="join">
                            <button
                                className="join-item btn btn-sm"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => p - 1)}
                            >
                                «
                            </button>
                            <button className="join-item btn btn-sm btn-active">
                                Page {page} / {totalPages}
                            </button>
                            <button
                                className="join-item btn btn-sm"
                                disabled={page >= totalPages}
                                onClick={() => setPage((p) => p + 1)}
                            >
                                »
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </MainLayout>
    );
}
