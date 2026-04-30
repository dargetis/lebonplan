"use client";

import React, { useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useCustom, useCustomMutation } from '@refinedev/core';
import Link from 'next/link';
import { ArrowLeft, Download, CheckCircle, Users } from 'lucide-react';
import { MainLayout } from '@/components/layout/main-layout';
import { ESCROW_SALES_SERVICE_URL } from '@/config/services';
import { translations } from '@/utils/i18n';

type DisputeStatus = 'OPEN' | 'MODERATOR_REQUESTED' | 'RESOLVED_REFUND' | 'RESOLVED_NORMAL';
type DisputeResolution = 'REFUND' | 'PARTIAL_REFUND' | 'NORMAL';

interface DisputeEvidence {
    url: string;
    uploadedBy: string;
    uploadedAt: string;
    label?: string;
}

interface DisputeUpdate {
    actorId: string;
    role: 'buyer' | 'seller' | 'admin';
    richText: string;
    createdAt: string;
}

interface DisputeDetail {
    id: string;
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    status: DisputeStatus;
    description: string;
    evidences: DisputeEvidence[];
    updates: DisputeUpdate[];
    moderatorRequestedAt: string | null;
    resolvedAt: string | null;
    resolvedBy: string | null;
    resolution: DisputeResolution | null;
    resolutionNote: string | null;
    createdAt: string;
    updatedAt: string;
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

const ROLE_LABELS: Record<string, string> = {
    buyer: 'Acheteur',
    seller: 'Vendeur',
    admin: 'Modérateur',
};

const ROLE_BADGES: Record<string, string> = {
    buyer: 'badge-warning',
    seller: 'badge-info',
    admin: 'badge-error',
};

function formatDate(value?: string | null) {
    if (!value) return '—';
    return new Date(value).toLocaleString('fr-FR');
}

export default function DisputeDetailPage() {
    const { locale = 'fr' } = useParams<{ locale: string }>();
    const searchParams = useSearchParams();
    const disputeId = searchParams.get('id') || '';
    const t = translations[locale as 'fr' | 'en'];

    const [resolveOpen, setResolveOpen] = useState(false);
    const [resolution, setResolution] = useState<DisputeResolution>('NORMAL');
    const [refundAmount, setRefundAmount] = useState('');
    const [resolutionNote, setResolutionNote] = useState('');
    const [resolveError, setResolveError] = useState<string | null>(null);
    const [urlLoadingIdx, setUrlLoadingIdx] = useState<number | null>(null);

    const { result, query } = useCustom<DisputeDetail>({
        url: `${ESCROW_SALES_SERVICE_URL}/disputes/${disputeId}`,
        method: 'get',
        queryOptions: { enabled: !!disputeId },
    });

    const { mutate: resolve, mutation: resolveMutation } = useCustomMutation();

    const dispute = result.data as DisputeDetail | undefined;

    const handleResolve = () => {
        setResolveError(null);
        if (resolution === 'PARTIAL_REFUND' && (!refundAmount || isNaN(Number(refundAmount)) || Number(refundAmount) <= 0)) {
            setResolveError('Saisissez un montant de remboursement valide.');
            return;
        }

        resolve(
            {
                url: `${ESCROW_SALES_SERVICE_URL}/disputes/${disputeId}/resolve`,
                method: 'patch',
                values: {
                    resolution,
                    refundAmount: resolution === 'PARTIAL_REFUND' ? Number(refundAmount) * 100 : undefined,
                    resolutionNote: resolutionNote.trim() || undefined,
                },
            },
            {
                onSuccess: () => {
                    setResolveOpen(false);
                    query.refetch();
                },
                onError: (err: any) => {
                    setResolveError(err?.response?.data?.message ?? 'Une erreur est survenue.');
                },
            }
        );
    };

    const handleGetEvidenceUrl = async (index: number) => {
        setUrlLoadingIdx(index);
        try {
            const res = await fetch(
                `${ESCROW_SALES_SERVICE_URL}/disputes/${disputeId}/evidence/${index}/url`,
                { credentials: 'include' }
            );
            if (!res.ok) throw new Error('Erreur URL');
            const { url } = await res.json() as { url: string };
            window.open(url, '_blank');
        } catch {
            // ignore
        } finally {
            setUrlLoadingIdx(null);
        }
    };

    const isResolved =
        dispute?.status === 'RESOLVED_REFUND' || dispute?.status === 'RESOLVED_NORMAL';
    const canResolve =
        dispute?.status === 'OPEN' || dispute?.status === 'MODERATOR_REQUESTED';

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                        <Link href={`/${locale}/disputes`} className="btn btn-ghost btn-sm mb-3" prefetch={false}>
                            <ArrowLeft size={16} />
                            Retour aux litiges
                        </Link>
                        <h1 className="text-2xl font-bold">Litige {disputeId?.slice(0, 8)}…</h1>
                        <p className="text-sm text-gray-600 mt-1">
                            Détail du litige — déclaration, messages, preuves et résolution.
                        </p>
                    </div>
                    {canResolve && (
                        <button
                            className="btn btn-error btn-sm self-start"
                            onClick={() => setResolveOpen(true)}
                        >
                            <CheckCircle size={16} />
                            Résoudre ce litige
                        </button>
                    )}
                </div>

                {!disputeId ? (
                    <div className="alert alert-error"><span>Aucun litige ciblé.</span></div>
                ) : query.isLoading ? (
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body flex-row items-center gap-3">
                            <span className="loading loading-spinner loading-md" />
                            <p className="text-sm text-gray-500">Chargement du litige…</p>
                        </div>
                    </div>
                ) : query.isError || !dispute ? (
                    <div className="alert alert-error"><span>Impossible de charger ce litige.</span></div>
                ) : (
                    <>
                        {/* Info card */}
                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                            <div className="card bg-base-100 shadow-xl xl:col-span-2">
                                <div className="card-body space-y-4">
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <span className={`badge ${DISPUTE_STATUS_BADGES[dispute.status] ?? 'badge-ghost'}`}>
                                            {DISPUTE_STATUS_LABELS[dispute.status] ?? dispute.status}
                                        </span>
                                        {dispute.resolution && (
                                            <span className="badge badge-outline text-xs">
                                                {dispute.resolution === 'REFUND' && 'Remboursement total'}
                                                {dispute.resolution === 'PARTIAL_REFUND' && 'Remboursement partiel'}
                                                {dispute.resolution === 'NORMAL' && 'Paiement vendeur'}
                                            </span>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Commande</p>
                                            <Link href={`/${locale}/commandes/detail?id=${dispute.orderId}`} className="link link-primary font-mono">
                                                {dispute.orderId}
                                            </Link>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Escrow</p>
                                            <p className="font-mono text-xs">{dispute.escrowId}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Acheteur</p>
                                            <Link href={`/${locale}/users?id=${dispute.buyerId}`} className="link link-primary font-mono text-xs">
                                                {dispute.buyerId}
                                            </Link>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Vendeur</p>
                                            <Link href={`/${locale}/users?id=${dispute.sellerId}`} className="link link-primary font-mono text-xs">
                                                {dispute.sellerId}
                                            </Link>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-wide text-gray-500">Ouvert le</p>
                                            <p>{formatDate(dispute.createdAt)}</p>
                                        </div>
                                        {dispute.moderatorRequestedAt && (
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Modérateur demandé le</p>
                                                <p>{formatDate(dispute.moderatorRequestedAt)}</p>
                                            </div>
                                        )}
                                        {dispute.resolvedAt && (
                                            <div>
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Résolu le</p>
                                                <p>{formatDate(dispute.resolvedAt)}</p>
                                            </div>
                                        )}
                                        {dispute.resolutionNote && (
                                            <div className="col-span-2">
                                                <p className="text-xs uppercase tracking-wide text-gray-500">Note de résolution</p>
                                                <p className="whitespace-pre-wrap">{dispute.resolutionNote}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Declaration */}
                            <div className="card bg-base-100 shadow-xl">
                                <div className="card-body">
                                    <h2 className="card-title text-base">Déclaration initiale</h2>
                                    <p className="text-sm whitespace-pre-wrap">{dispute.description}</p>
                                </div>
                            </div>
                        </div>

                        {/* Updates timeline */}
                        <div className="card bg-base-100 shadow-xl">
                            <div className="card-body">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="card-title text-base">
                                        <Users size={18} />
                                        Suivi du litige ({dispute.updates.length} message{dispute.updates.length !== 1 ? 's' : ''})
                                    </h2>
                                </div>
                                {dispute.updates.length === 0 ? (
                                    <p className="text-sm text-gray-400">Aucun message échangé.</p>
                                ) : (
                                    <ol className="relative border-l border-gray-200 ml-3 space-y-6">
                                        {dispute.updates.map((u, i) => (
                                            <li key={i} className="ml-6">
                                                <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-base-200 ring-8 ring-base-100">
                                                    <span className="text-xs font-bold">{i + 1}</span>
                                                </span>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className={`badge badge-sm ${ROLE_BADGES[u.role] ?? 'badge-ghost'}`}>
                                                        {ROLE_LABELS[u.role] ?? u.role}
                                                    </span>
                                                    <span className="text-xs text-gray-400">
                                                        {formatDate(u.createdAt)}
                                                    </span>
                                                </div>
                                                <p className="text-sm whitespace-pre-wrap">{u.richText}</p>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        </div>

                        {/* Evidence */}
                        {dispute.evidences.length > 0 && (
                            <div className="card bg-base-100 shadow-xl">
                                <div className="card-body">
                                    <h2 className="card-title text-base">
                                        Preuves ({dispute.evidences.length})
                                    </h2>
                                    <div className="overflow-x-auto">
                                        <table className="table table-sm">
                                            <thead>
                                                <tr>
                                                    <th>#</th>
                                                    <th>Label</th>
                                                    <th>Déposé par</th>
                                                    <th>Date</th>
                                                    <th></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {dispute.evidences.map((ev, i) => (
                                                    <tr key={i}>
                                                        <td>{i + 1}</td>
                                                        <td>{ev.label ?? `Preuve ${i + 1}`}</td>
                                                        <td>
                                                            <span className="font-mono text-xs">{ev.uploadedBy}</span>
                                                        </td>
                                                        <td className="text-xs">{formatDate(ev.uploadedAt)}</td>
                                                        <td>
                                                            <button
                                                                className="btn btn-ghost btn-xs"
                                                                onClick={() => void handleGetEvidenceUrl(i)}
                                                                disabled={urlLoadingIdx === i}
                                                            >
                                                                {urlLoadingIdx === i ? (
                                                                    <span className="loading loading-spinner loading-xs" />
                                                                ) : (
                                                                    <Download size={14} />
                                                                )}
                                                                Télécharger
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Resolve Modal */}
            {resolveOpen && (
                <div className="modal modal-open">
                    <div className="modal-box max-w-lg">
                        <h3 className="font-bold text-lg mb-4">Résoudre le litige</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="label">
                                    <span className="label-text font-medium">Type de résolution</span>
                                </label>
                                <div className="space-y-2">
                                    {([
                                        { value: 'NORMAL', label: 'Paiement normal au vendeur', desc: "L'escrow passe en READY_FOR_SETTLEMENT. Le vendeur est payé intégralement." },
                                        { value: 'REFUND', label: 'Remboursement total à l\'acheteur', desc: "L'escrow passe en REFUNDED. L'acheteur est remboursé intégralement." },
                                        { value: 'PARTIAL_REFUND', label: 'Remboursement partiel', desc: "Saisissez le montant (FCFA) à rembourser à l'acheteur. Le reste va au vendeur." },
                                    ] as Array<{ value: DisputeResolution; label: string; desc: string }>).map((opt) => (
                                        <label key={opt.value} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer ${resolution === opt.value ? 'border-primary bg-primary/5' : 'border-base-300'}`}>
                                            <input
                                                type="radio"
                                                name="resolution"
                                                className="radio radio-primary mt-0.5"
                                                value={opt.value}
                                                checked={resolution === opt.value}
                                                onChange={() => setResolution(opt.value)}
                                            />
                                            <div>
                                                <p className="font-medium text-sm">{opt.label}</p>
                                                <p className="text-xs text-gray-500">{opt.desc}</p>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {resolution === 'PARTIAL_REFUND' && (
                                <div>
                                    <label className="label">
                                        <span className="label-text font-medium">Montant remboursé à l'acheteur (FCFA)</span>
                                    </label>
                                    <input
                                        type="number"
                                        className="input input-bordered w-full"
                                        placeholder="ex: 5000"
                                        value={refundAmount}
                                        onChange={(e) => setRefundAmount(e.target.value)}
                                        min={1}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Le reste de l'escrow sera versé au vendeur.
                                    </p>
                                </div>
                            )}

                            <div>
                                <label className="label">
                                    <span className="label-text font-medium">Note de résolution (optionnelle)</span>
                                </label>
                                <textarea
                                    className="textarea textarea-bordered w-full"
                                    rows={3}
                                    placeholder="Explication de la décision pour les parties…"
                                    value={resolutionNote}
                                    onChange={(e) => setResolutionNote(e.target.value)}
                                    maxLength={2000}
                                />
                            </div>

                            {resolveError && (
                                <div className="alert alert-error">
                                    <span>{resolveError}</span>
                                </div>
                            )}
                        </div>

                        <div className="modal-action">
                            <button
                                className="btn btn-ghost"
                                onClick={() => { setResolveOpen(false); setResolveError(null); }}
                                disabled={resolveMutation.isPending}
                            >
                                Annuler
                            </button>
                            <button
                                className="btn btn-error"
                                onClick={handleResolve}
                                disabled={resolveMutation.isPending}
                            >
                                {resolveMutation.isPending && <span className="loading loading-spinner loading-sm" />}
                                Confirmer la résolution
                            </button>
                        </div>
                    </div>
                    <div className="modal-backdrop" onClick={() => setResolveOpen(false)} />
                </div>
            )}
        </MainLayout>
    );
}
