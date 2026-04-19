'use client';

import React, { useState } from 'react';
import { ActorDeliverySummary, ActorDeliveryStepSummary, Transporter } from '@/models';
import { ChevronDown, Package, Route, Truck } from 'lucide-react';

const STEP_STATUS_META = {
  pending: { label: 'En attente', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  active: { label: 'En cours', className: 'bg-sky-50 text-sky-800 border-sky-200' },
  completed: { label: 'Terminée', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  failed: { label: 'Bloquée', className: 'bg-rose-50 text-rose-800 border-rose-200' },
  skipped: { label: 'Ignorée', className: 'bg-zinc-100 text-zinc-700 border-zinc-200' },
} as const;

const DELIVERY_STATUS_LABELS: Record<string, string> = {
  pending: 'À lancer',
  in_progress: 'En circulation',
  completed: 'Terminée',
  failed: 'En incident',
  cancelled: 'Annulée',
};

const PACKAGE_STATUS_LABELS: Record<string, string> = {
  CREATED: 'Préparé',
  DELIVERED: 'Livré',
  RETURNED: 'Retourné',
};

interface ActorDeliveryListProps {
  deliveries: ActorDeliverySummary[];
  role: 'transporter' | 'relay_point' | 'agency';
  loading?: boolean;
  title: string;
  subtitle: string;
  emptyTitle: string;
  emptyDescription: string;
  transporterOptions?: Transporter[];
  onReassignTransporter?: (deliveryId: string, stepId: string, newTransporterId: string) => void;
  reassigningStepId?: string | null;
}

function formatDate(value?: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleString('fr-FR');
}

function formatWeight(weightGrams: number) {
  if (weightGrams >= 1000) {
    return `${(weightGrams / 1000).toFixed(weightGrams % 1000 === 0 ? 0 : 1)} kg`;
  }
  return `${weightGrams} g`;
}

function actorNarrative(
  role: ActorDeliveryListProps['role'],
  delivery: ActorDeliverySummary,
): { eyebrow: string; headline: string; description: string } {
  const focus = delivery.focusStep ?? delivery.currentStep;
  const relayName = focus?.relayPointName ?? delivery.packageFinalRelayPointName ?? 'point relais';

  if (role === 'transporter') {
    return {
      eyebrow: focus?.stepStatus === 'active' ? 'Action en cours' : 'Prochaine prise en charge',
      headline:
        focus?.stepStatus === 'active'
          ? `Vous avez ce colis en main`
          : `Colis à prendre en charge vers ${relayName}`,
      description:
        focus?.stepStatus === 'completed'
          ? 'Ce trajet est archivé mais reste consultable avec son parcours complet.'
          : `${focus?.handlerLabel ?? 'Un acteur'} transmet ce colis à ${focus?.recipientLabel ?? 'un autre acteur'}.`,
    };
  }

  if (role === 'relay_point') {
    return {
      eyebrow: focus?.stepStatus === 'active' ? 'Au comptoir' : 'À préparer',
      headline:
        focus?.stepStatus === 'completed'
          ? 'Colis déjà traité par votre point relais'
          : `Colis attendu ou présent chez ${relayName}`,
      description:
        focus?.stepStatus === 'active'
          ? 'Gardez visible la prochaine remise pour éviter les recherches inutiles.'
          : `${focus?.handlerLabel ?? 'Un acteur'} et ${focus?.recipientLabel ?? 'un acteur'} encadrent ce passage.`,
    };
  }

  return {
    eyebrow: 'Supervision agence',
    headline:
      focus?.stepStatus === 'active'
        ? 'Livraison actuellement opérée par votre réseau'
        : 'Livraison à surveiller ou à redistribuer',
    description:
      focus?.stepStatus === 'pending'
        ? 'Vous pouvez réaffecter le transporteur tant que l’étape n’a pas démarré.'
        : 'Le détail des étapes permet de voir rapidement où la chaîne a ralenti.',
  };
}

export function ActorDeliveryList({
  deliveries,
  role,
  loading,
  title,
  subtitle,
  emptyTitle,
  emptyDescription,
  transporterOptions = [],
  onReassignTransporter,
  reassigningStepId,
}: ActorDeliveryListProps) {
  const [expandedDeliveryIds, setExpandedDeliveryIds] = useState<string[]>([]);
  const [selectedTransporters, setSelectedTransporters] = useState<Record<string, string>>({});

  const toggleExpanded = (deliveryId: string) => {
    setExpandedDeliveryIds((current) =>
      current.includes(deliveryId)
        ? current.filter((item) => item !== deliveryId)
        : [...current, deliveryId],
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-slate-100 p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Delivery Desk</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{subtitle}</p>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          Chargement des livraisons...
        </div>
      ) : deliveries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">{emptyTitle}</h2>
          <p className="mt-2 text-sm text-slate-500">{emptyDescription}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {deliveries.map((delivery) => {
            const focus = delivery.focusStep ?? delivery.currentStep;
            const copy = actorNarrative(role, delivery);
            const isExpanded = expandedDeliveryIds.includes(delivery.deliveryId);
            const stepMeta = focus ? STEP_STATUS_META[focus.stepStatus as keyof typeof STEP_STATUS_META] : null;
            const canReassign =
              role === 'agency'
              && focus?.stepStatus === 'pending'
              && !!onReassignTransporter
              && (focus.stepHandlerType === 'TRANSPORTER' || focus.stepRecipientType === 'TRANSPORTER');
            const reassignableStep = canReassign ? focus : null;

            return (
              <div
                key={delivery.deliveryId}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="grid gap-4 border-b border-slate-100 p-6 lg:grid-cols-[1.7fr_1fr]">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white">
                        <Package size={14} />
                        {delivery.packageCode}
                      </div>
                      <div className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
                        {DELIVERY_STATUS_LABELS[delivery.deliveryStatus] ?? delivery.deliveryStatus}
                      </div>
                      <div className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
                        {PACKAGE_STATUS_LABELS[delivery.packageStatus] ?? delivery.packageStatus}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{copy.eyebrow}</p>
                      <h2 className="mt-2 text-xl font-semibold text-slate-900">{copy.headline}</h2>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{copy.description}</p>
                    </div>

                    <div className="grid gap-3 md:grid-cols-3">
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Dimensions</p>
                        <p className="mt-2 text-sm font-medium text-slate-900">
                          {formatWeight(delivery.packageWeightGrams)} • {delivery.packageHeightCm} × {delivery.packageWidthCm} cm
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Étape mise en avant</p>
                        <p className="mt-2 text-sm font-medium text-slate-900">
                          {focus ? `${focus.handlerLabel} → ${focus.recipientLabel}` : 'Parcours indisponible'}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Point utile</p>
                        <p className="mt-2 text-sm font-medium text-slate-900">
                          {focus?.relayPointName ?? delivery.packageFinalRelayPointName ?? 'Aucun point relais'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 rounded-3xl bg-slate-950 p-5 text-white">
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Statut courant</p>
                      <div className="mt-3 flex items-center gap-3">
                        <span className={`rounded-full border px-3 py-1 text-xs font-medium ${stepMeta?.className ?? 'border-white/20 bg-white/10 text-white'}`}>
                          {stepMeta?.label ?? 'Sans étape'}
                        </span>
                        <span className="text-sm text-slate-300">
                          {focus?.stepDescription ?? 'Consultez le détail des étapes pour ce colis.'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-slate-300">
                      <div className="flex items-center justify-between gap-3">
                        <span>Créée</span>
                        <span>{formatDate(delivery.deliveryCreatedAt) ?? 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Dernier repère</span>
                        <span>{formatDate(focus?.stepStartedAt ?? delivery.deliveryStartedAt) ?? 'Pas encore démarré'}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>ETA</span>
                        <span>{formatDate(delivery.deliveryEstimatedEnd) ?? 'À confirmer'}</span>
                      </div>
                    </div>

                    {canReassign && (
                      <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Truck size={16} />
                          Réaffecter le transporteur
                        </div>
                        <p className="text-xs leading-5 text-slate-300">
                          Tant que l’étape n’a pas commencé, vous pouvez redistribuer ce passage vers un autre transporteur de l’agence.
                        </p>
                        <select
                          className="select select-bordered w-full bg-white text-slate-900"
                          value={selectedTransporters[reassignableStep!.stepId] ?? ''}
                          onChange={(event) =>
                            setSelectedTransporters((current) => ({
                              ...current,
                              [reassignableStep!.stepId]: event.target.value,
                            }))
                          }
                        >
                          <option value="">Choisir un transporteur</option>
                          {transporterOptions.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn btn-sm w-full border-none bg-white text-slate-950 hover:bg-slate-200"
                          disabled={
                            !selectedTransporters[reassignableStep!.stepId]
                            || selectedTransporters[reassignableStep!.stepId] === reassignableStep!.stepHandlerId
                            || reassigningStepId === reassignableStep!.stepId
                          }
                          onClick={() =>
                            onReassignTransporter?.(
                              delivery.deliveryId,
                              reassignableStep!.stepId,
                              selectedTransporters[reassignableStep!.stepId],
                            )
                          }
                        >
                          {reassigningStepId === reassignableStep!.stepId ? 'Réaffectation...' : 'Valider la réaffectation'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4">
                  <button
                    className="flex w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
                    onClick={() => toggleExpanded(delivery.deliveryId)}
                  >
                    <span className="flex items-center gap-2">
                      <Route size={16} />
                      Voir le parcours détaillé et les points de passage
                    </span>
                    <ChevronDown
                      size={18}
                      className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="mt-4 space-y-3">
                      {delivery.steps.map((step: ActorDeliveryStepSummary) => {
                        const meta = STEP_STATUS_META[step.stepStatus as keyof typeof STEP_STATUS_META];
                        const isFocus = focus?.stepId === step.stepId;
                        return (
                          <div
                            key={step.stepId}
                            className={`rounded-2xl border p-4 ${isFocus ? 'border-slate-900 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${isFocus ? 'bg-white text-slate-950' : 'bg-slate-100 text-slate-700'}`}>
                                  {step.sequence}
                                </div>
                                <div>
                                  <p className="text-sm font-semibold">
                                    {step.handlerLabel} → {step.recipientLabel}
                                  </p>
                                  <p className={`text-xs ${isFocus ? 'text-slate-300' : 'text-slate-500'}`}>
                                    {step.stepDescription ?? 'Étape sans note descriptive'}
                                  </p>
                                </div>
                              </div>
                              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${isFocus ? 'border-white/20 bg-white/10 text-white' : meta.className}`}>
                                {meta.label}
                              </span>
                            </div>

                            <div className={`mt-3 grid gap-3 md:grid-cols-3 ${isFocus ? 'text-slate-200' : 'text-slate-600'}`}>
                              <div>
                                <p className="text-[11px] uppercase tracking-[0.24em]">Point de passage</p>
                                <p className="mt-1 text-sm">
                                  {step.relayPointName ?? step.stepCustomLocation ?? 'Aucun lieu précisé'}
                                </p>
                              </div>
                              <div>
                                <p className="text-[11px] uppercase tracking-[0.24em]">Démarrage</p>
                                <p className="mt-1 text-sm">{formatDate(step.stepStartedAt) ?? 'Pas démarrée'}</p>
                              </div>
                              <div>
                                <p className="text-[11px] uppercase tracking-[0.24em]">Clôture</p>
                                <p className="mt-1 text-sm">{formatDate(step.stepCompletedAt) ?? 'En attente'}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
