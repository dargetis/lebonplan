"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation, useGetIdentity } from '@refinedev/core';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { LOGISTICS_SERVICE_URL } from '@/config/services';
import type { AgencyAttachmentRequest, Transporter, TransporterType } from '@/models';
import { useSessionContextStore } from '@/stores/session-context.store';
import { Truck, Save } from 'lucide-react';
import { getTransporterKycPath } from './profile-routes';
import { TransporterZonesSelector } from '@/components/logistics/transporter-zones-selector';
import { KYC_STATUS_LABELS, kycStatusBadgeClass } from '@/utils/kyc-labels';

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
  const {
    result: attachmentRequestsResult,
    query: attachmentRequestsQuery,
  } = useCustom<AgencyAttachmentRequest[]>({
    url: transporter
      ? `${LOGISTICS_SERVICE_URL}/agencies/invitations/requests/mine?actorType=TRANSPORTER&actorId=${transporter.id}`
      : '',
    method: 'get',
    queryOptions: { enabled: !!transporter },
  });
  const { mutate: createAttachmentRequest, mutation: createAttachmentRequestMutation } = useCustomMutation();
  const { mutate: cancelAttachmentRequest, mutation: cancelAttachmentRequestMutation } = useCustomMutation();
  const [invitationCode, setInvitationCode] = useState('');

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

  const attachmentRequests = Array.isArray(attachmentRequestsResult?.data) ? attachmentRequestsResult.data : [];
  const pendingAttachmentRequest = attachmentRequests.find((request) => request.status === 'pending');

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
                className={`badge ${kycStatusBadgeClass(transporter.kycStatus)}`}
              >
                {KYC_STATUS_LABELS[transporter.kycStatus]}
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

      <div className="rounded-2xl border border-base-300 bg-base-200/60 p-4">
        <div className="flex flex-col gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-base-content/50">Rattachement agence</div>
            <p className="mt-2 text-sm text-base-content/70">
              Si vous rejoignez une agence, votre transporteur passera en statut <span className="font-medium">Activé via agence</span>,
              mais restera non opérationnel tant que l’agence elle-même n’est pas exploitable.
            </p>
          </div>

          {pendingAttachmentRequest ? (
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="font-medium">Demande en attente · {pendingAttachmentRequest.agencyName}</div>
                  <div className="text-sm text-base-content/70">
                    Envoyée le {new Date(pendingAttachmentRequest.createdAt).toLocaleDateString()}.
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={cancelAttachmentRequestMutation.isPending}
                  onClick={() =>
                    cancelAttachmentRequest(
                      {
                        url: `${LOGISTICS_SERVICE_URL}/agencies/invitations/requests/${pendingAttachmentRequest.id}/cancel`,
                        method: 'post',
                        values: {},
                      },
                      {
                        onSuccess: async () => {
                          alert('Demande annulée avec succès');
                          await attachmentRequestsQuery.refetch();
                        },
                        onError: () => {
                          alert("Erreur lors de l'annulation de la demande");
                        },
                      },
                    )
                  }
                >
                  {cancelAttachmentRequestMutation.isPending ? 'Annulation...' : 'Annuler la demande'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="form-control flex-1">
                <label className="label"><span className="label-text">Code d&apos;invitation</span></label>
                <input
                  type="text"
                  className="input input-bordered w-full uppercase"
                  value={invitationCode}
                  onChange={(event) => setInvitationCode(event.target.value.toUpperCase())}
                  placeholder="Ex: A1B2C3D4"
                  maxLength={32}
                />
              </div>
              <button
                type="button"
                className="btn btn-outline"
                disabled={!invitationCode.trim() || createAttachmentRequestMutation.isPending || attachmentRequestsQuery.isLoading}
                onClick={() =>
                  createAttachmentRequest(
                    {
                      url: `${LOGISTICS_SERVICE_URL}/agencies/invitations/requests`,
                      method: 'post',
                      values: {
                        actorType: 'TRANSPORTER',
                        actorId: transporter.id,
                        code: invitationCode.trim(),
                      },
                    },
                    {
                      onSuccess: async () => {
                        alert('Demande envoyée avec succès');
                        setInvitationCode('');
                        await attachmentRequestsQuery.refetch();
                      },
                      onError: (error: any) => {
                        alert(error?.response?.data?.message || error?.message || "Erreur lors de l'envoi de la demande");
                      },
                    },
                  )
                }
              >
                {createAttachmentRequestMutation.isPending ? 'Envoi...' : 'Demander le rattachement'}
              </button>
            </div>
          )}

          {attachmentRequests.length > 0 ? (
            <div className="space-y-2">
              <div className="text-sm font-medium">Historique récent</div>
              {attachmentRequests.slice(0, 3).map((request) => (
                <div key={request.id} className="flex items-center justify-between rounded-xl border border-base-300 bg-base-100 px-4 py-3">
                  <div>
                    <div className="font-medium">{request.agencyName}</div>
                    <div className="text-sm text-base-content/70">
                      {request.status === 'approved'
                        ? 'Validée'
                        : request.status === 'rejected'
                          ? 'Rejetée'
                          : request.status === 'cancelled'
                            ? 'Annulée'
                            : 'En attente'} · code {request.submittedCode} · {new Date(request.createdAt).toLocaleDateString()}
                    </div>
                    {request.rejectionReason ? (
                      <div className="text-sm text-error">{request.rejectionReason}</div>
                    ) : null}
                  </div>
                  <span className={`badge ${
                    request.status === 'approved'
                      ? 'badge-success'
                      : request.status === 'rejected'
                        ? 'badge-error'
                        : request.status === 'cancelled'
                          ? 'badge-ghost'
                          : 'badge-warning'
                  }`}>
                    {request.status === 'approved'
                      ? 'Validée'
                      : request.status === 'rejected'
                        ? 'Rejetée'
                        : request.status === 'cancelled'
                          ? 'Annulée'
                          : 'En attente'}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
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
