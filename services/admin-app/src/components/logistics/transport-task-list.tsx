'use client';

import React, { useMemo, useState } from 'react';
import { Package, Route, Truck } from 'lucide-react';
import { Transporter, TransportTaskSummary } from '@/models';

interface TransportTaskListProps {
  tasks: TransportTaskSummary[];
  title: string;
  subtitle: string;
  emptyTitle: string;
  emptyDescription: string;
  mode: 'claim' | 'agency';
  loading?: boolean;
  transporterOptions?: Transporter[];
  onClaim?: (task: TransportTaskSummary) => void;
  onAssign?: (task: TransportTaskSummary, transporterId: string) => void;
  busyStepId?: string | null;
}

function formatWeight(weightGrams: number) {
  if (weightGrams >= 1000) {
    return `${(weightGrams / 1000).toFixed(weightGrams % 1000 === 0 ? 0 : 1)} kg`;
  }
  return `${weightGrams} g`;
}

function formatPrice(priceFcfa: number) {
  return new Intl.NumberFormat('fr-FR').format(priceFcfa) + ' FCFA';
}

export function TransportTaskList({
  tasks,
  title,
  subtitle,
  emptyTitle,
  emptyDescription,
  mode,
  loading,
  transporterOptions = [],
  onClaim,
  onAssign,
  busyStepId,
}: TransportTaskListProps) {
  const [selectedTransporters, setSelectedTransporters] = useState<Record<string, string>>({});
  const sortedTransporters = useMemo(
    () => [...transporterOptions].sort((a, b) => a.name.localeCompare(b.name)),
    [transporterOptions],
  );

  return (
    <section className="space-y-4">
      <div>
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
          <Route size={16} />
          {title}
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{subtitle}</p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          Chargement des transports...
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h2 className="text-base font-semibold text-slate-900">{emptyTitle}</h2>
          <p className="mt-2 text-sm text-slate-500">{emptyDescription}</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tasks.map((task) => {
            const selectedTransporterId = selectedTransporters[task.stepId] ?? '';
            const isBusy = busyStepId === task.stepId;

            return (
              <article key={task.stepId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white">
                    <Package size={14} />
                    {task.packageCode}
                  </span>
                  <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
                    {mode === 'agency' ? 'A assigner' : 'A prendre'}
                  </span>
                </div>

                <div className="mt-4">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {task.fromRelayPointCity} &rarr; {task.toRelayPointCity}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {task.fromRelayPointName} vers {task.toRelayPointName}
                  </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Colis</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {formatWeight(task.packageWeightGrams)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Dimensions</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {task.packageHeightCm} x {task.packageWidthCm} cm
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Prix</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {formatPrice(task.priceFcfa)}
                    </p>
                  </div>
                </div>

                {mode === 'agency' ? (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <select
                      className="select select-bordered min-h-10 flex-1"
                      value={selectedTransporterId}
                      onChange={(event) =>
                        setSelectedTransporters((current) => ({
                          ...current,
                          [task.stepId]: event.target.value,
                        }))
                      }
                    >
                      <option value="">Choisir un transporteur</option>
                      {sortedTransporters.map((transporter) => (
                        <option key={transporter.id} value={transporter.id}>
                          {transporter.name}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn min-h-10 bg-slate-950 text-white hover:bg-slate-800"
                      disabled={!selectedTransporterId || isBusy}
                      onClick={() => onAssign?.(task, selectedTransporterId)}
                    >
                      <Truck size={16} />
                      {isBusy ? 'Assignation...' : 'Assigner'}
                    </button>
                  </div>
                ) : (
                  <button
                    className="btn mt-4 w-full min-h-10 bg-slate-950 text-white hover:bg-slate-800"
                    disabled={isBusy}
                    onClick={() => onClaim?.(task)}
                  >
                    <Truck size={16} />
                    {isBusy ? 'Prise en charge...' : 'Prendre ce colis'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
