"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { TabFilter } from '@/components/ui/tab-filter';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import {
    Eye,
    Package,
    Truck,
    CheckCircle,
    XCircle,
    Clock,
    ExternalLink,
    MapPin,
    ArrowRight,
    BarChart3,
    X,
} from 'lucide-react';
import { Delivery, DeliveryStatus } from '@/models';
import { LOGISTICS_SERVICE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';

// ─── Types ────────────────────────────────────────────────────────────────────

interface DeliveryRouteStep {
    id: string;
    deliveryId: string;
    handlerType: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
    handlerId: string;
    recipientType: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
    recipientId: string;
    description?: string | null;
    status: string;
    isMandatory: boolean;
    relayPointId?: string | null;
    customLocation?: string | null;
    startedAt?: string | Date | null;
    completedAt?: string | Date | null;
    estimatedArrival?: string | Date | null;
    position: number;
}

interface DeliveryRoute {
    deliveryId: string;
    packageId: string;
    trackingCode: string;
    status: DeliveryStatus;
    steps: DeliveryRouteStep[];
    totalSteps: number;
    completedSteps: number;
    progressPercentage: number;
    currentStep?: DeliveryRouteStep | null;
    estimatedDelivery?: string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<DeliveryStatus, { label: string; badge: string; icon: React.ReactNode }> = {
    pending:     { label: 'En attente',  badge: 'badge-warning',    icon: <Clock size={12} /> },
    in_progress: { label: 'En cours',    badge: 'badge-info',       icon: <Truck size={12} /> },
    completed:   { label: 'Terminée',    badge: 'badge-success',    icon: <CheckCircle size={12} /> },
    failed:      { label: 'Échouée',     badge: 'badge-error',      icon: <XCircle size={12} /> },
    cancelled:   { label: 'Annulée',     badge: 'badge-error',      icon: <XCircle size={12} /> },
};

const STEP_STATUS_CONFIG: Record<string, { badge: string; label: string }> = {
    pending:   { badge: 'badge-ghost',   label: 'En attente' },
    active:    { badge: 'badge-info',    label: 'En cours' },
    completed: { badge: 'badge-success', label: 'Effectuée' },
    failed:    { badge: 'badge-error',   label: 'Échouée' },
};

const HANDLER_LABELS: Record<string, string> = {
    SELLER:      'Vendeur',
    BUYER:       'Acheteur',
    TRANSPORTER: 'Transporteur',
    RELAY_POINT: 'Point relais',
};

function formatDate(value?: Date | string | null, withTime = false) {
    if (!value) return '—';
    const date = new Date(value);
    return withTime ? date.toLocaleString('fr-FR') : date.toLocaleDateString('fr-FR');
}

function StatusBadge({ status }: { status: DeliveryStatus | string }) {
    const cfg = STATUS_CONFIG[status as DeliveryStatus] ?? STATUS_CONFIG.pending;
    return (
        <span className={`badge ${cfg.badge} gap-1`}>
            {cfg.icon}
            {cfg.label}
        </span>
    );
}

// ─── Stats card ───────────────────────────────────────────────────────────────

function StatCard({
    label, value, icon, badge, onClick, active,
}: {
    label: string;
    value: number | string;
    icon: React.ReactNode;
    badge?: string;
    onClick?: () => void;
    active?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`stats shadow card text-left w-full transition-all ${active ? 'ring-2 ring-primary' : 'hover:shadow-md'}`}
        >
            <div className="stat">
                <div className="stat-figure text-base-content/30">{icon}</div>
                <div className="stat-title text-xs">{label}</div>
                <div className={`stat-value text-2xl ${badge ?? ''}`}>{value}</div>
            </div>
        </button>
    );
}

// ─── Detail drawer ────────────────────────────────────────────────────────────

function DeliveryDetailDrawer({
    delivery,
    locale,
    onClose,
}: {
    delivery: Delivery | null;
    locale: string;
    onClose: () => void;
}) {
    const [routeData, setRouteData] = useState<DeliveryRoute | null>(null);
    const [routeLoading, setRouteLoading] = useState(false);
    const [routeError, setRouteError] = useState<string | null>(null);

    // Fetch route when delivery changes
    useEffect(() => {
        if (!delivery) {
            setRouteData(null);
            return;
        }
        setRouteLoading(true);
        setRouteError(null);

        axiosInstance
            .get<DeliveryRoute>(`${LOGISTICS_SERVICE_URL}/deliveries/${delivery.id}/route`)
            .then((res) => setRouteData(res.data))
            .catch((err) => {
                const msg = err?.response?.data?.message ?? err?.message ?? String(err);
                setRouteError(msg);
            })
            .finally(() => setRouteLoading(false));
    }, [delivery?.id]);

    const open = !!delivery;

    return (
        <>
            {/* Overlay */}
            {open && (
                <div
                    className="fixed inset-0 bg-black/30 z-40"
                    onClick={onClose}
                />
            )}

            {/* Drawer panel */}
            <div
                className={`fixed top-0 right-0 h-full w-full max-w-xl bg-base-100 shadow-2xl z-50 flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}
            >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-base-300">
                    <div>
                        <h2 className="font-bold text-base">Détail livraison</h2>
                        {delivery && (
                            <p className="text-xs text-gray-500 font-mono mt-0.5">{delivery.id}</p>
                        )}
                    </div>
                    <button className="btn btn-sm btn-ghost btn-circle" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                    {delivery && (
                        <>
                            {/* Infos de base */}
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide">Statut</p>
                                    <div className="mt-1"><StatusBadge status={delivery.status} /></div>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide">Package</p>
                                    <a
                                        href={`/${locale}/packages?id=${delivery.packageId}`}
                                        className="link link-primary font-mono text-xs mt-1 block"
                                    >
                                        {delivery.packageId}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide">Créée le</p>
                                    <p className="mt-1">{formatDate(delivery.createdAt, true)}</p>
                                </div>
                                {delivery.startedAt && (
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Démarrée le</p>
                                        <p className="mt-1">{formatDate(delivery.startedAt, true)}</p>
                                    </div>
                                )}
                                {delivery.estimatedEnd && (
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Livraison estimée</p>
                                        <p className="mt-1">{formatDate(delivery.estimatedEnd)}</p>
                                    </div>
                                )}
                                {delivery.completedAt && (
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Terminée le</p>
                                        <p className="mt-1 font-semibold text-success">{formatDate(delivery.completedAt, true)}</p>
                                    </div>
                                )}
                            </div>

                            <div className="divider my-0" />

                            {/* Route + étapes */}
                            <div>
                                <h3 className="font-semibold text-sm mb-3">Parcours de livraison</h3>

                                {routeLoading && (
                                    <div className="flex items-center gap-2 text-sm text-gray-500 py-4">
                                        <span className="loading loading-spinner loading-sm" />
                                        Chargement des étapes…
                                    </div>
                                )}

                                {routeError && (
                                    <div className="alert alert-warning text-sm">
                                        <span>Impossible de charger les étapes : {routeError}</span>
                                    </div>
                                )}

                                {routeData && !routeLoading && (
                                    <>
                                        {/* Barre de progression */}
                                        <div className="mb-4">
                                            <div className="flex justify-between text-xs text-gray-500 mb-1">
                                                <span>Progression</span>
                                                <span>{routeData.completedSteps}/{routeData.totalSteps} étape{routeData.totalSteps > 1 ? 's' : ''}</span>
                                            </div>
                                            <progress
                                                className={`progress w-full ${routeData.status === 'completed' ? 'progress-success' : routeData.status === 'failed' ? 'progress-error' : 'progress-info'}`}
                                                value={routeData.progressPercentage}
                                                max={100}
                                            />
                                        </div>

                                        {/* Code tracking */}
                                        {routeData.trackingCode && (
                                            <div className="flex items-center gap-2 mb-4 p-2 rounded bg-base-200 text-xs font-mono">
                                                <Package size={14} />
                                                <span className="text-gray-500">Code suivi :</span>
                                                <span className="font-semibold">{routeData.trackingCode}</span>
                                            </div>
                                        )}

                                        {/* Étapes */}
                                        <ol className="relative border-l border-base-300 ml-2 space-y-4">
                                            {routeData.steps.map((step, i) => {
                                                const cfg = STEP_STATUS_CONFIG[step.status] ?? STEP_STATUS_CONFIG.pending;
                                                return (
                                                    <li key={step.id} className="ml-5">
                                                        <span className={`absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-base-100 ${step.status === 'completed' ? 'bg-success' : step.status === 'active' ? 'bg-info' : step.status === 'failed' ? 'bg-error' : 'bg-base-300'}`}>
                                                            <span className="text-[9px] text-white font-bold">{i + 1}</span>
                                                        </span>
                                                        <div className="pl-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className="text-xs font-medium text-gray-700">
                                                                    {HANDLER_LABELS[step.handlerType] ?? step.handlerType}
                                                                </span>
                                                                <ArrowRight size={10} className="text-gray-400 shrink-0" />
                                                                <span className="text-xs text-gray-500">
                                                                    {HANDLER_LABELS[step.recipientType] ?? step.recipientType}
                                                                </span>
                                                                <span className={`badge badge-xs ${cfg.badge}`}>{cfg.label}</span>
                                                                {step.isMandatory && (
                                                                    <span className="badge badge-xs badge-neutral">obligatoire</span>
                                                                )}
                                                            </div>
                                                            {step.description && (
                                                                <p className="text-xs text-gray-500 mt-0.5">{step.description}</p>
                                                            )}
                                                            {(step.relayPointId || step.customLocation) && (
                                                                <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                                                                    <MapPin size={10} />
                                                                    {step.customLocation ?? (
                                                                        <span className="font-mono">{step.relayPointId}</span>
                                                                    )}
                                                                </div>
                                                            )}
                                                            {step.completedAt && (
                                                                <p className="text-[10px] text-gray-400 mt-0.5">
                                                                    Terminée {formatDate(step.completedAt, true)}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    </>
                                )}

                                {!routeData && !routeLoading && !routeError && (
                                    <p className="text-sm text-gray-400">Aucun itinéraire disponible pour cette livraison.</p>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="flex-none border-t border-base-300 px-5 py-3 flex justify-end gap-2">
                    <button className="btn btn-sm btn-ghost" onClick={onClose}>Fermer</button>
                    {delivery && (
                        <a
                            href={`/${locale}/packages?id=${delivery.packageId}`}
                            className="btn btn-sm btn-outline"
                        >
                            <Package size={14} /> Voir le colis
                        </a>
                    )}
                </div>
            </div>
        </>
    );
}

// ─── Page principale ──────────────────────────────────────────────────────────

const DeliveriesPage = () => {
    const { locale = 'fr' } = useParams<{ locale: string }>();
    const searchParams = useSearchParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(15);
    const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);

    // orderId depuis URL (ex: lien depuis la page commandes)
    const orderId = searchParams.get('orderId') || '';

    const statusFilterOptions = [
        { key: 'all', label: 'Toutes' },
        { key: 'pending',     label: 'En attente' },
        { key: 'in_progress', label: 'En cours' },
        { key: 'completed',   label: 'Terminées' },
        { key: 'failed',      label: 'Échouées' },
        { key: 'cancelled',   label: 'Annulées' },
    ];

    // Requête principale
    const { result: data, query: { isLoading, refetch } } = useList<Delivery>({
        resource: 'deliveries',
        pagination: { currentPage: page, pageSize },
        filters: activeFilter !== 'all' ? [{ field: 'status', operator: 'eq', value: activeFilter }] : [],
    });

    // Compteurs par statut (pour les KPI cards)
    const { result: countInProgress } = useList<Delivery>({
        resource: 'deliveries',
        pagination: { currentPage: 1, pageSize: 1 },
        filters: [{ field: 'status', operator: 'eq', value: 'in_progress' }],
    });
    const { result: countCompleted } = useList<Delivery>({
        resource: 'deliveries',
        pagination: { currentPage: 1, pageSize: 1 },
        filters: [{ field: 'status', operator: 'eq', value: 'completed' }],
    });
    const { result: countFailed } = useList<Delivery>({
        resource: 'deliveries',
        pagination: { currentPage: 1, pageSize: 1 },
        filters: [{ field: 'status', operator: 'eq', value: 'failed' }],
    });
    const { result: countPending } = useList<Delivery>({
        resource: 'deliveries',
        pagination: { currentPage: 1, pageSize: 1 },
        filters: [{ field: 'status', operator: 'eq', value: 'pending' }],
    });

    useEffect(() => {
        setPage(1);
        refetch();
    }, [activeFilter, refetch]);

    const handleView = useCallback((delivery: Delivery) => {
        setSelectedDelivery(delivery);
    }, []);

    const columns: TableColumn<Delivery>[] = [
        {
            key: 'id',
            title: 'Référence',
            render: (record) => (
                <span className="font-mono text-xs text-gray-500">
                    {record.id.substring(0, 8)}…
                </span>
            ),
        },
        {
            key: 'packageId',
            title: 'Colis',
            render: (record) => (
                <a
                    href={`/${locale}/packages?id=${record.packageId}`}
                    className="link link-primary font-mono text-xs"
                    onClick={(e) => e.stopPropagation()}
                >
                    {record.packageId.substring(0, 8)}…
                </a>
            ),
        },
        {
            key: 'status',
            title: 'Statut',
            render: (record) => <StatusBadge status={record.status} />,
        },
        {
            key: 'createdAt',
            title: 'Créée le',
            render: (record) => (
                <span className="text-sm">{formatDate(record.createdAt)}</span>
            ),
        },
        {
            key: 'startedAt',
            title: 'Démarrée le',
            render: (record) => (
                <span className="text-sm">{formatDate(record.startedAt)}</span>
            ),
        },
        {
            key: 'estimatedEnd',
            title: 'Livraison est.',
            render: (record) => (
                <span className="text-sm">{formatDate(record.estimatedEnd)}</span>
            ),
        },
        {
            key: 'completedAt',
            title: 'Terminée le',
            render: (record) => record.completedAt ? (
                <span className="text-sm text-success font-medium">{formatDate(record.completedAt)}</span>
            ) : (
                <span className="text-gray-400 text-sm">—</span>
            ),
        },
        {
            key: 'actions',
            title: '',
            render: (record) => (
                <div className="flex justify-end gap-1">
                    <button
                        className="btn btn-square btn-sm btn-ghost"
                        onClick={() => handleView(record)}
                        title="Voir les détails"
                    >
                        <Eye size={16} />
                    </button>
                    <a
                        href={`/${locale}/packages?id=${record.packageId}`}
                        className="btn btn-square btn-sm btn-ghost"
                        title="Voir le colis"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <ExternalLink size={16} />
                    </a>
                </div>
            ),
        },
    ];

    const totalDeliveries = data?.total ?? 0;

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">

                {/* ── Header ─────────────────────────────────────── */}
                <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{t.deliveries.title}</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Suivi de toutes les livraisons en cours et archivées sur la plateforme.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500 mt-2 md:mt-0">
                        <BarChart3 size={16} />
                        <span>{totalDeliveries.toLocaleString()} livraison{totalDeliveries > 1 ? 's' : ''} au total</span>
                    </div>
                </div>

                {/* ── Bannière filtre par commande ────────────────── */}
                {orderId && (
                    <div className="alert alert-info py-2">
                        <Truck size={16} />
                        <span className="text-sm">
                            Affichage filtré pour la commande{' '}
                            <a href={`/${locale}/commandes/detail?id=${orderId}`} className="link font-mono font-semibold">
                                {orderId.substring(0, 8)}…
                            </a>
                        </span>
                        <a href={`/${locale}/deliveries`} className="btn btn-xs btn-ghost ml-auto">
                            Tout afficher
                        </a>
                    </div>
                )}

                {/* ── KPI Cards ───────────────────────────────────── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        label="En attente de dépôt"
                        value={countPending?.total ?? '…'}
                        icon={<Clock size={28} />}
                        badge="text-warning"
                        onClick={() => setActiveFilter('pending')}
                        active={activeFilter === 'pending'}
                    />
                    <StatCard
                        label="En cours d'acheminement"
                        value={countInProgress?.total ?? '…'}
                        icon={<Truck size={28} />}
                        badge="text-info"
                        onClick={() => setActiveFilter('in_progress')}
                        active={activeFilter === 'in_progress'}
                    />
                    <StatCard
                        label="Livrées avec succès"
                        value={countCompleted?.total ?? '…'}
                        icon={<CheckCircle size={28} />}
                        badge="text-success"
                        onClick={() => setActiveFilter('completed')}
                        active={activeFilter === 'completed'}
                    />
                    <StatCard
                        label="Échouées ou annulées"
                        value={(countFailed?.total ?? 0)}
                        icon={<XCircle size={28} />}
                        badge="text-error"
                        onClick={() => setActiveFilter('failed')}
                        active={activeFilter === 'failed'}
                    />
                </div>

                {/* ── Filtres + recherche ─────────────────────────── */}
                <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
                    <TabFilter
                        options={statusFilterOptions}
                        value={activeFilter}
                        onChange={(val) => {
                            setActiveFilter(val);
                            setPage(1);
                        }}
                    />
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={() => {}}
                        placeholder="Rechercher par code colis…"
                        className="md:w-72"
                    />
                </div>

                {/* ── Tableau ─────────────────────────────────────── */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<Delivery>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucune livraison trouvée pour ce filtre."
                        />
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

            {/* ── Drawer de détail ────────────────────────────────── */}
            <DeliveryDetailDrawer
                delivery={selectedDelivery}
                locale={String(locale)}
                onClose={() => setSelectedDelivery(null)}
            />
        </MainLayout>
    );
};

export default DeliveriesPage;
