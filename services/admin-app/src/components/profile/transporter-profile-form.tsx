"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation, useGetIdentity } from '@refinedev/core';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { LOGISTICS_SERVICE_URL } from '@/config/services';
import type { Transporter, TransporterType } from '@/models';
import { useSessionContextStore } from '@/stores/session-context.store';
import { Truck, Save } from 'lucide-react';
import { getTransporterKycPath } from './profile-routes';
import { TransporterZonesSelector } from '@/components/logistics/transporter-zones-selector';

const MASS_G_CONFIG: QuantityWithUnitConfig = {
  returnUnit: 'g',
  units: [
    { id: 'kg', shortLabel: 'kg', longLabel: 'kilogramme(s)', factorToBase: 1000 },
    { id: 'g', shortLabel: 'g', longLabel: 'gramme(s)', factorToBase: 1 },
  ],
};
const LENGTH_CM_CONFIG: QuantityWithUnitConfig = {
  returnUnit: 'cm',
  units: [
    { id: 'm', shortLabel: 'm', longLabel: 'mètre(s)', factorToBase: 100 },
    { id: 'dm', shortLabel: 'dm', longLabel: 'décimètre(s)', factorToBase: 10 },
    { id: 'cm', shortLabel: 'cm', longLabel: 'centimètre(s)', factorToBase: 1 },
    { id: 'mm', shortLabel: 'mm', longLabel: 'millimètre(s)', factorToBase: 0.1 },
  ],
};

const TRANSPORTER_TYPES: TransporterType[] = ['TAXI', 'MOTO', 'VELO', 'CARGO', 'BUS', 'CAMION'];

const TYPE_LABELS: Record<TransporterType, string> = {
  TAXI: 'Taxi',
  MOTO: 'Moto',
  VELO: 'Vélo',
  CARGO: 'Cargo / Fourgon',
  BUS: 'Bus / Minibus',
  CAMION: 'Camion',
};

export function TransporterProfileForm() {
  const { locale = 'fr' } = useParams();
  const { data: identity } = useGetIdentity<{ id?: string }>();
  const entityId = useSessionContextStore((state) => state.activeTransporterId);
  const { result, query } = useCustom<Transporter[]>({
    url: identity?.id ? `${LOGISTICS_SERVICE_URL}/transporters/by-representant/${identity.id}` : '',
    method: 'get',
    queryOptions: { enabled: !!identity?.id },
  });
  const transporter = useMemo(
    () => (entityId && Array.isArray(result?.data) ? result.data.find((item) => item.id === entityId) : undefined),
    [result?.data, entityId],
  );

  const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
  const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
  const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);
  const [zones, setZones] = useState<string[]>([]);

  React.useEffect(() => {
    if (!transporter) return;
    setCapacityWeightGrams(transporter.capacityWeightGrams);
    setCapacityHeightCm(transporter.capacityHeightCm);
    setCapacityWidthCm(transporter.capacityWidthCm);
    setZones(Array.isArray(transporter.zones) ? transporter.zones : []);
  }, [transporter?.id]);

  const { mutate: updateTransporter, mutation } = useCustomMutation();

  if (query.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (!transporter) {
    return (
      <div className="alert alert-warning">
        <span>Transporteur introuvable pour cette session ou cette URL.</span>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    updateTransporter(
      {
        url: `${LOGISTICS_SERVICE_URL}/transporters/${entityId}`,
        method: 'put',
        values: {
          name: (formData.get('name') as string) ?? '',
          type: (formData.get('type') as string) ?? transporter.type,
          capacityWeightGrams: Number(formData.get('capacityWeightGrams')),
          capacityHeightCm: Number(formData.get('capacityHeightCm')),
          capacityWidthCm: Number(formData.get('capacityWidthCm')),
          zones: ((formData.get('zones') as string) ?? '').split(',').map((s) => s.trim()).filter(Boolean),
          phoneNumber: (formData.get('phoneNumber') as string) ?? '',
          email: (formData.get('email') as string) || undefined,
          licenseNumber: (formData.get('licenseNumber') as string) || undefined,
          vehicleInfo: (formData.get('vehicleInfo') as string) || undefined,
        },
      },
      {
        onSuccess: async () => {
          alert('Profil transporteur mis à jour avec succès');
          await query.refetch();
        },
        onError: () => {
          alert('Erreur lors de la mise à jour du transporteur');
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Truck size={28} className="text-primary" />
        <div>
          <h2 className="text-xl font-semibold">Profil du transporteur</h2>
          <p className="text-sm text-base-content/70">Mettez à jour votre véhicule, vos capacités et vos zones desservies.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-200/60 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-base-content/50">Vérification d’identité</div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`badge ${
                  transporter.kycStatus === 'approved' || transporter.kycStatus === 'exempt'
                    ? 'badge-success'
                    : transporter.kycStatus === 'rejected'
                      ? 'badge-error'
                      : 'badge-warning'
                }`}
              >
                {transporter.kycStatus === 'approved' || transporter.kycStatus === 'exempt'
                  ? 'Vérifié'
                  : transporter.kycStatus === 'rejected'
                    ? 'Refusé'
                    : 'En attente'}
              </span>
              <span className="text-sm text-base-content/70">
                {transporter.kycStatus === 'approved' || transporter.kycStatus === 'exempt'
                  ? 'Vos documents ont été validés.'
                  : transporter.kycStatus === 'rejected'
                    ? "Des documents ont été refusés. Consultez l'onglet dédié."
                    : 'Envoyez vos pièces justificatives pour valider votre compte.'}
              </span>
            </div>
          </div>
          <Link href={getTransporterKycPath(String(locale))} className="btn btn-outline btn-sm">
            Mes documents
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Informations de base</legend>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="form-control">
              <label className="label"><span className="label-text">Nom *</span></label>
              <input type="text" name="name" className="input input-bordered w-full" defaultValue={transporter.name} required />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Type *</span></label>
              <select name="type" className="select select-bordered w-full" defaultValue={transporter.type} required>
                {TRANSPORTER_TYPES.map((type) => (
                  <option key={type} value={type}>{TYPE_LABELS[type]}</option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Capacité</legend>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <QuantityWithUnitInput config={MASS_G_CONFIG} label="Capacité poids *" name="capacityWeightGrams" value={capacityWeightGrams} onChange={setCapacityWeightGrams} min={1} required />
            <QuantityWithUnitInput config={LENGTH_CM_CONFIG} label="Hauteur max *" name="capacityHeightCm" value={capacityHeightCm} onChange={setCapacityHeightCm} min={1} required />
            <QuantityWithUnitInput config={LENGTH_CM_CONFIG} label="Largeur max *" name="capacityWidthCm" value={capacityWidthCm} onChange={setCapacityWidthCm} min={1} required />
            <div className="form-control md:col-span-2">
              <label className="label"><span className="label-text">Villes desservies *</span></label>
              <TransporterZonesSelector value={zones} onChange={setZones} name="zones" />
            </div>
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Contact et véhicule</legend>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="form-control">
              <label className="label"><span className="label-text">Téléphone *</span></label>
              <input type="text" name="phoneNumber" className="input input-bordered w-full" defaultValue={transporter.phoneNumber || ''} required />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Email</span></label>
              <input type="email" name="email" className="input input-bordered w-full" defaultValue={transporter.email || ''} />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Numéro de licence</span></label>
              <input type="text" name="licenseNumber" className="input input-bordered w-full" defaultValue={transporter.licenseNumber || ''} />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Info véhicule</span></label>
              <input type="text" name="vehicleInfo" className="input input-bordered w-full" defaultValue={transporter.vehicleInfo || ''} />
            </div>
          </div>
        </fieldset>

        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary gap-2" disabled={mutation.isPending}>
            {mutation.isPending ? <span className="loading loading-spinner loading-sm" /> : <Save size={18} />}
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}
