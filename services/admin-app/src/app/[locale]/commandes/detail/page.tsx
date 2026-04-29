"use client";

import React from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useCustom } from '@refinedev/core';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { MainLayout } from '@/components/layout/main-layout';
import { ESCROW_SALES_SERVICE_URL } from '@/config/services';
import { AdminOrderDetailResponse } from '@/models';
import { translations } from '@/utils/i18n';

const ORDER_STATUS_LABELS: Record<string, string> = {
    PENDING: 'En attente',
    PAYMENT_REQUESTED: 'Paiement demandé',
    PAYMENT_CONFIRMED: 'Paiement confirmé',
    PARTIALLY_SHIPPED: 'Expédition partielle',
    PARTIALLY_DELIVERED: 'Livraison partielle',
    FULLY_DELIVERED: 'Entièrement livrée',
    COMPLETED: 'Terminée',
    CANCELLED: 'Annulée',
};

const ORDER_STATUS_BADGES: Record<string, string> = {
    PENDING: 'badge-warning',
    PAYMENT_REQUESTED: 'badge-info',
    PAYMENT_CONFIRMED: 'badge-primary',
    PARTIALLY_SHIPPED: 'badge-info',
    PARTIALLY_DELIVERED: 'badge-info',
    FULLY_DELIVERED: 'badge-success',
    COMPLETED: 'badge-success',
    CANCELLED: 'badge-error',
};

const ESCROW_STATUS_LABELS: Record<string, string> = {
    PENDING: 'En attente',
    FUNDS_LOCKED: 'Fonds sécurisés',
    SHIPPED: 'Expédié',
    PARTIALLY_DELIVERED: 'Livraison partielle',
    DELIVERED: 'Livré',
    UNDER_REVIEW: 'En revue',
    READY_FOR_SETTLEMENT: 'Prêt pour versement',
    SETTLEMENT_IN_PROGRESS: 'Versement en cours',
    SETTLED: 'Payé',
    DISPUTE: 'Litige',
    REFUNDED: 'Remboursé',
};

const ESCROW_STATUS_BADGES: Record<string, string> = {
    PENDING: 'badge-warning',
    FUNDS_LOCKED: 'badge-primary',
    SHIPPED: 'badge-info',
    PARTIALLY_DELIVERED: 'badge-warning',
    DELIVERED: 'badge-info',
    UNDER_REVIEW: 'badge-warning',
    READY_FOR_SETTLEMENT: 'badge-info',
    SETTLEMENT_IN_PROGRESS: 'badge-info',
    SETTLED: 'badge-success',
    DISPUTE: 'badge-error',
    REFUNDED: 'badge-neutral',
};

function formatDate(value?: string | Date | null) {
    if (!value) return '—';
    return new Date(value).toLocaleString('fr-FR');
}

function formatMoney(value?: number | null) {
    return `${(value ?? 0).toLocaleString()} FCFA`;
}

export default function CommandeDetailPage() {
    const { locale = 'fr' } = useParams<{ locale: string }>();
    const searchParams = useSearchParams();
    const orderId = searchParams.get('id') || '';
    const t = translations[locale as 'fr' | 'en'];

    const { result, query } = useCustom<AdminOrderDetailResponse>({
        url: `${ESCROW_SALES_SERVICE_URL}/admin/orders/${orderId}`,
        method: 'get',
        queryOptions: { enabled: !!orderId },
    });

    const order = result.data as AdminOrderDetailResponse | undefined;

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <Link href={`/${locale}/commandes`} className="btn btn-ghost btn-sm mb-3">
                            <ArrowLeft size={16} />
                            Retour aux commandes
                        </Link>
                        <h1 className="text-2xl font-bold">Commande {orderId || '—'}</h1>
                        <p className="text-sm text-gray-600 mt-1">
                            Vue admin enrichie : commande, acheteur, articles, escrows et signaux logistiques.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Link href={`/${locale}/payments?orderId=${orderId}`} className="btn btn-outline btn-sm">
                            Paiements
                        </Link>
                        <Link href={`/${locale}/deliveries?orderId=${orderId}`} className="btn btn-outline btn-sm">
                            Livraisons
                        </Link>
                    </div>
                </div>

                {!orderId ? (
                    <div className="alert alert-error">
                        <span>Aucune commande ciblée.</span>
                    </div>
                ) : query.isLoading ? (
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <span className="loading loading-spinner loading-md" />
                            <p className="text-sm text-gray-500">Chargement du détail commande…</p>
                        </div>
                    </div>
                ) : query.isError || !order ? (
                    <div className="alert alert-error">
                        <span>Impossible de charger le détail complet de cette commande.</span>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                            <div className="card bg-base-100 shadow-xl xl:col-span-2">
                                <div className="card-body space-y-5">
                                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Statut global</p>
                                            <div className={`badge ${ORDER_STATUS_BADGES[order.status] ?? 'badge-ghost'} mt-2`}>
                                                {ORDER_STATUS_LABELS[order.status] ?? order.status}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Montant total</p>
                                                <p className="font-semibold text-lg">{formatMoney(order.totalAmountInFCFA)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Articles</p>
                                                <p className="font-semibold text-lg">{order.totalItems}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Acheteur</p>
                                            <Link href={`/${locale}/users?id=${order.buyerId}`} className="link link-primary font-mono">
                                                {order.buyerId}
                                            </Link>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Point relais</p>
                                            <p className="font-mono">{order.relayPointId}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Téléphone</p>
                                            <p>{order.buyerPhone}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Email</p>
                                            <p>{order.buyerEmail}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Créée le</p>
                                            <p>{formatDate(order.createdAt)}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Dernière mise à jour</p>
                                            <p>{formatDate(order.updatedAt)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="card bg-base-100 shadow-xl">
                                <div className="card-body">
                                    <h2 className="card-title text-base">Lecture admin</h2>
                                    <div className="space-y-3 text-sm">
                                        <p>
                                            {order.uniqueSellers.length} vendeur{order.uniqueSellers.length > 1 ? 's' : ''} impliqué{order.uniqueSellers.length > 1 ? 's' : ''}.
                                        </p>
                                        <p>
                                            {order.escrows.length} escrow{order.escrows.length > 1 ? 's' : ''} trouvé{order.escrows.length > 1 ? 's' : ''} pour cette commande.
                                        </p>
                                        <p className="text-gray-500">
                                            Utilise les blocs vendeur ci-dessous pour vérifier si l’état financier suit bien l’état logistique attendu.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="card bg-base-100 shadow-xl">
                            <div className="card-body">
                                <div className="flex items-center justify-between">
                                    <h2 className="card-title text-base">Articles de la commande</h2>
                                    <span className="text-sm text-gray-500">{order.items.length} ligne(s)</span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="table">
                                        <thead>
                                            <tr>
                                                <th>Article</th>
                                                <th>Vendeur</th>
                                                <th>Quantité</th>
                                                <th>PU</th>
                                                <th>Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {order.items.map((item) => (
                                                <tr key={item.itemId}>
                                                    <td>
                                                        <div className="font-medium">{item.name}</div>
                                                        <div className="text-xs text-gray-500 font-mono">{item.announceId}</div>
                                                    </td>
                                                    <td>
                                                        <Link href={`/${locale}/users?id=${item.sellerId}`} className="link link-primary font-mono text-sm">
                                                            {item.sellerId}
                                                        </Link>
                                                    </td>
                                                    <td>{item.quantity}</td>
                                                    <td>{formatMoney(item.unitPriceInFCFA)}</td>
                                                    <td className="font-semibold">{formatMoney(item.totalPriceInFCFA)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                            {order.escrows.map((sellerBlock) => (
                                <div key={sellerBlock.escrowId} className="card bg-base-100 shadow-xl">
                                    <div className="card-body space-y-5">
                                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                                            <div>
                                                <h2 className="card-title text-base">Bloc vendeur</h2>
                                                <Link href={`/${locale}/users?id=${sellerBlock.sellerId}`} className="link link-primary font-mono">
                                                    {sellerBlock.sellerId}
                                                </Link>
                                            </div>
                                            <div className={`badge ${ESCROW_STATUS_BADGES[sellerBlock.escrow.status] ?? 'badge-ghost'}`}>
                                                {ESCROW_STATUS_LABELS[sellerBlock.escrow.status] ?? sellerBlock.escrow.status}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Montant vendeur</p>
                                                <p className="font-semibold">{formatMoney(sellerBlock.totalAmountForSellerInFCFA)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Montant escrow</p>
                                                <p className="font-semibold">{formatMoney(sellerBlock.escrow.amountInFCFA)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Articles vendeur</p>
                                                <p className="font-semibold">{sellerBlock.itemCount}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Livraisons liées</p>
                                                {sellerBlock.escrow.deliveryIds?.length > 0 ? (
                                                    <div className="space-y-0.5">
                                                        {sellerBlock.escrow.deliveryIds.map((id) => (
                                                            <p key={id} className="font-mono text-xs">{id}</p>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="font-mono text-xs text-gray-400">—</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 text-sm">
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Fonds sécurisés</p>
                                                <p>{formatDate(sellerBlock.escrow.fundsLockedAt)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Sous revue</p>
                                                <p>{formatDate(sellerBlock.escrow.underReviewAt)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Prêt versement</p>
                                                <p>{formatDate(sellerBlock.escrow.readyForSettlementAt)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Versement démarré</p>
                                                <p>{formatDate(sellerBlock.escrow.settlementStartedAt)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Payé le</p>
                                                <p>{formatDate(sellerBlock.escrow.settledAt)}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <h3 className="font-semibold">Articles couverts par cet escrow</h3>
                                                <span className="text-xs text-gray-500">escrow {sellerBlock.escrowId}</span>
                                            </div>
                                            <div className="overflow-x-auto">
                                                <table className="table table-sm">
                                                    <thead>
                                                        <tr>
                                                            <th>Article</th>
                                                            <th>Quantité</th>
                                                            <th>PU</th>
                                                            <th>Total</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {sellerBlock.items.map((item) => (
                                                            <tr key={item.itemId}>
                                                                <td>
                                                                    <div className="font-medium">{item.name}</div>
                                                                    <div className="text-xs text-gray-500 font-mono">{item.announceId}</div>
                                                                </td>
                                                                <td>{item.quantity}</td>
                                                                <td>{formatMoney(item.unitPriceInFCFA)}</td>
                                                                <td>{formatMoney(item.totalPriceInFCFA)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-end">
                            <Link href={`/${locale}/deliveries?orderId=${order.orderId}`} className="btn btn-outline btn-sm">
                                Voir la piste livraisons
                                <ExternalLink size={16} />
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </MainLayout>
    );
}
