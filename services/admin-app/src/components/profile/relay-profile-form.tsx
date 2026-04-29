"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation, useGetIdentity } from '@refinedev/core';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { GOOGLE_PROXY_BASE_URL, LOGISTICS_SERVICE_URL } from '@/config/services';
import type { AddressSelectionData } from '@lebonplan/shared-address-selector';
import type { AgencyAttachmentRequest, RelayPoint } from '@/models';
import { useSessionContextStore } from '@/stores/session-context.store';
import { MapPin, Save } from 'lucide-react';
import { getRelayKycPath } from './profile-routes';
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

export function RelayProfileForm() {
  const { locale = 'fr' } = useParams();
  const { data: identity } = useGetIdentity<{ id?: string }>();
  const entityId = useSessionContextStore((state) => state.activeRelayPointId);
  const { result, query } = useCustom<RelayPoint[]>({
    url: identity?.id ? `${LOGISTICS_SERVICE_URL}/relay-points/by-representant/${identity.id}` : '',
    method: 'get',
    queryOptions: { enabled: !!identity?.id },
  });
  const relayPoint = Array.isArray(result?.data) ? result.data.find((item) => item.id === entityId) : undefined;

  const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
  const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
  const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
  const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);

  React.useEffect(() => {
    if (!relayPoint) return;
    setSelectedAddress({
      type: 'google_place',
      googlePlaceId: '',
      latitude: Number(relayPoint.latitude),
      longitude: Number(relayPoint.longitude),
      accuracy: 50,
      formattedAddress: relayPoint.address,
      displayAddress: relayPoint.address,
      isCustomDisplayAddress: true,
      city: relayPoint.city,
    });
    setCapacityWeightGrams(relayPoint.capacityWeightGrams);
    setCapacityHeightCm(relayPoint.capacityHeightCm);
    setCapacityWidthCm(relayPoint.capacityWidthCm);
  }, [relayPoint?.id]);

  const { mutate: updateRelayPoint, mutation } = useCustomMutation();
  const {
    result: attachmentRequestsResult,
    query: attachmentRequestsQuery,
  } = useCustom<AgencyAttachmentRequest[]>({
    url: relayPoint
      ? `${LOGISTICS_SERVICE_URL}/agencies/invitations/requests/mine?actorType=RELAY_POINT&actorId=${relayPoint.id}`
      : '',
    method: 'get',
    queryOptions: { enabled: !!relayPoint },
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

  if (!relayPoint) {
    return (
      <div className="alert alert-warning">
        <span>Point relais introuvable pour cette session ou cette URL.</span>
      </div>
    );
  }

  const attachmentRequests = Array.isArray(attachmentRequestsResult?.data) ? attachmentRequestsResult.data : [];
  const pendingAttachmentRequest = attachmentRequests.find((request) => request.status === 'pending');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedAddress?.latitude == null || selectedAddress?.longitude == null) {
      alert('Veuillez sélectionner une adresse valide.');
      return;
    }
    const formData = new FormData(e.currentTarget);
    updateRelayPoint(
      {
        url: `${LOGISTICS_SERVICE_URL}/relay-points/${entityId}`,
        method: 'put',
        values: {
          name: (formData.get('name') as string) ?? '',
          address: selectedAddress.displayAddress ?? selectedAddress.formattedAddress ?? '',
          city: selectedAddress.city ?? '',
          latitude: String(selectedAddress.latitude),
          longitude: String(selectedAddress.longitude),
          capacityWeightGrams: Number(formData.get('capacityWeightGrams')),
          capacityHeightCm: Number(formData.get('capacityHeightCm')),
          capacityWidthCm: Number(formData.get('capacityWidthCm')),
          contactPerson: (formData.get('contactPerson') as string) || undefined,
          contactPhone: (formData.get('contactPhone') as string) ?? '',
          contactEmail: (formData.get('contactEmail') as string) || undefined,
          openingHours: (formData.get('openingHours') as string) || undefined,
          specialInstructions: (formData.get('specialInstructions') as string) || undefined,
        },
      },
      {
        onSuccess: async () => {
          alert('Profil du point relais mis à jour avec succès');
          await query.refetch();
        },
        onError: () => {
          alert('Erreur lors de la mise à jour du point relais');
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <MapPin size={28} className="text-primary" />
        <div>
          <h2 className="text-xl font-semibold">Profil du point relais</h2>
          <p className="text-sm text-base-content/70">Mettez à jour votre adresse, votre capacité et vos informations de contact.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-200/60 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-base-content/50">Contrôle KYC</div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`badge ${kycStatusBadgeClass(relayPoint.kycStatus)}`}
              >
                {KYC_STATUS_LABELS[relayPoint.kycStatus]}
              </span>
              <span className="text-sm text-base-content/70">
                Déposez et suivez vos pièces KYC dans l’onglet dédié.
              </span>
            </div>
          </div>
          <Link href={getRelayKycPath(String(locale))} className="btn btn-outline btn-sm">
            Ouvrir le dossier KYC
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-200/60 p-4">
        <div className="flex flex-col gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-base-content/50">Rattachement agence</div>
            <p className="mt-2 text-sm text-base-content/70">
              Vous pouvez demander le rattachement de ce point relais a une agence operationnelle. Une fois accepte,
              il passera en statut <span className="font-medium">Activé via agence</span>.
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
                        actorType: 'RELAY_POINT',
                        actorId: relayPoint.id,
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
          <div className="mt-4">
            <div className="form-control">
              <label className="label"><span className="label-text">Nom du point relais *</span></label>
              <input type="text" name="name" className="input input-bordered w-full" defaultValue={relayPoint.name} required />
            </div>
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Adresse</legend>
          <div className="mt-4">
            <AddressSelectorField
              value={selectedAddress}
              onChange={setSelectedAddress}
              label="Adresse"
              required
              googleBaseUrl={GOOGLE_PROXY_BASE_URL}
              showLabel={false}
            />
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Capacité</legend>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <QuantityWithUnitInput config={MASS_G_CONFIG} label="Capacité poids *" name="capacityWeightGrams" value={capacityWeightGrams} onChange={setCapacityWeightGrams} min={1} required />
            <QuantityWithUnitInput config={LENGTH_CM_CONFIG} label="Hauteur max *" name="capacityHeightCm" value={capacityHeightCm} onChange={setCapacityHeightCm} min={1} required />
            <QuantityWithUnitInput config={LENGTH_CM_CONFIG} label="Largeur max *" name="capacityWidthCm" value={capacityWidthCm} onChange={setCapacityWidthCm} min={1} required />
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Contact et horaires</legend>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="form-control">
              <label className="label"><span className="label-text">Personne de contact</span></label>
              <input type="text" name="contactPerson" className="input input-bordered w-full" defaultValue={relayPoint.contactPerson || ''} />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Téléphone *</span></label>
              <input type="text" name="contactPhone" className="input input-bordered w-full" defaultValue={relayPoint.contactPhone || ''} required />
            </div>
            <div className="form-control md:col-span-2">
              <label className="label"><span className="label-text">Email</span></label>
              <input type="email" name="contactEmail" className="input input-bordered w-full" defaultValue={relayPoint.contactEmail || ''} />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Horaires d'ouverture</span></label>
              <input type="text" name="openingHours" className="input input-bordered w-full" defaultValue={relayPoint.openingHours || ''} />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Instructions spéciales</span></label>
              <textarea name="specialInstructions" className="textarea textarea-bordered w-full" rows={2} defaultValue={relayPoint.specialInstructions || ''} />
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
