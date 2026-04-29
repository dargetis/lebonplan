"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { Building2, Save } from 'lucide-react';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { type AddressSelectionData } from '@lebonplan/shared-address-selector';
import { GOOGLE_PROXY_BASE_URL, LOGISTICS_SERVICE_URL } from '@/config/services';
import type { Agency, AgencyAttachmentRequest } from '@/models';
import { KYC_STATUS_LABELS, kycStatusBadgeClass } from '@/utils/kyc-labels';

type AgencyInvitationCode = {
  agencyId: string;
  agencyName: string;
  invitationCode: string | null;
};

export function AgencyProfileForm() {
  const { result: agencyResult, query: agencyQuery } = useCustom<Agency>({
    url: `${LOGISTICS_SERVICE_URL}/agencies/me`,
    method: 'get',
  });
  const agency = agencyQuery.isError ? undefined : ((agencyResult?.data as Agency | undefined) ?? undefined);
  const hasAgency = Boolean(agency);
  const isLoading = agencyQuery.isLoading;
  const refetch = agencyQuery.refetch;

  const { mutate: updateAgency, mutation } = useCustomMutation();
  const isUpdating = mutation.isPending;
  const {
    result: attachmentRequestsResult,
    query: attachmentRequestsQuery,
  } = useCustom<AgencyAttachmentRequest[]>({
    url: `${LOGISTICS_SERVICE_URL}/agencies/me/invitations/requests?status=pending`,
    method: 'get',
    queryOptions: { enabled: hasAgency },
  });
  const {
    result: invitationCodeResult,
    query: invitationCodeQuery,
  } = useCustom<AgencyInvitationCode>({
    url: `${LOGISTICS_SERVICE_URL}/agencies/me/invitation-code`,
    method: 'get',
    queryOptions: { enabled: hasAgency },
  });
  const { mutate: approveAttachmentRequest, mutation: approveAttachmentRequestMutation } = useCustomMutation();
  const { mutate: rejectAttachmentRequest, mutation: rejectAttachmentRequestMutation } = useCustomMutation();
  const { mutate: regenerateInvitationCode, mutation: regenerateInvitationCodeMutation } = useCustomMutation();

  const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
  const initializedAgencyIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!agency?.address) {
      setSelectedAddress(null);
      initializedAgencyIdRef.current = null;
      return;
    }

    const city = agency.city || agency.address.split(',').map((p) => p.trim()).at(-1) || '';
    if (initializedAgencyIdRef.current === agency.id && selectedAddress?.displayAddress === agency.address) {
      return;
    }

    setSelectedAddress({
      type: 'google_place',
      googlePlaceId: '',
      latitude: 0,
      longitude: 0,
      accuracy: 50,
      formattedAddress: agency.address,
      displayAddress: agency.address,
      isCustomDisplayAddress: true,
      city,
    });
    initializedAgencyIdRef.current = agency.id;
  }, [agency?.id, agency?.address, agency?.city]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const { serviceCities: _removedServiceCities, ...metadataWithoutServiceCities } = (agency?.metadata ?? {}) as Record<string, unknown>;
    const payload = {
      name: (formData.get('name') as string) ?? '',
      description: (formData.get('description') as string) || undefined,
      phoneNumber: (formData.get('phoneNumber') as string) ?? '',
      email: (formData.get('email') as string) ?? '',
      address: selectedAddress?.displayAddress || (formData.get('address') as string),
      city: selectedAddress?.city || (formData.get('city') as string),
      licenseNumber: (formData.get('licenseNumber') as string) ?? '',
      metadata: metadataWithoutServiceCities,
    };

    updateAgency(
      {
        url: `${LOGISTICS_SERVICE_URL}/agencies/me/update`,
        method: 'put',
        values: payload,
      },
      {
        onSuccess: async () => {
          alert('Agence mise à jour avec succès');
          initializedAgencyIdRef.current = null;
          await refetch();
        },
        onError: (error) => {
          console.error('Failed to update agency:', error);
          alert("Erreur lors de la mise à jour de l'agence");
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (!agency) {
    return (
      <div className="alert alert-warning">
        <span>Aucune agence trouvée pour cette session. Passe par le parcours de création d’agence.</span>
      </div>
    );
  }

  const currentAgency = agency;
  const pendingAttachmentRequests = Array.isArray(attachmentRequestsResult?.data) ? attachmentRequestsResult.data : [];
  const invitationCode = invitationCodeResult?.data?.invitationCode ?? currentAgency.invitationCode ?? null;
  const hasInvitationCode = Boolean(invitationCode);
  const agencyReady = currentAgency.kycStatus === 'approved' || currentAgency.kycStatus === 'exempt';
  const agencyKycBadgeClass = kycStatusBadgeClass(currentAgency.kycStatus);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Building2 size={28} className="text-primary" />
        <div>
          <h2 className="text-xl font-semibold">Profil de l’agence</h2>
          <p className="text-sm text-base-content/70">Mettez à jour les informations publiques et opérationnelles de votre agence.</p>
        </div>
      </div>

      {!agencyReady ? (
        <div className="alert alert-warning">
          <span>
            Votre agence n’est pas encore active. Déposez le contrat signé dans l’onglet KYC, puis attendez la validation de votre dossier.
          </span>
        </div>
      ) : null}

      <div className="rounded-2xl border border-base-300 bg-base-200/60 p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Code d&apos;invitation agence</h3>
            <p className="text-sm text-base-content/70">
              Un seul code actif par agence. Le régénérer met à jour le code courant sans toucher aux demandes déjà créées.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={regenerateInvitationCodeMutation.isPending || invitationCodeQuery.isLoading}
            onClick={() =>
              regenerateInvitationCode(
                {
                  url: `${LOGISTICS_SERVICE_URL}/agencies/me/invitation-code/regenerate`,
                  method: 'post',
                  values: {},
                },
                {
                  onSuccess: async () => {
                    await invitationCodeQuery.refetch();
                  },
                  onError: () => {
                    alert("Erreur lors de la régénération du code d'invitation");
                  },
                },
              )
            }
          >
            {regenerateInvitationCodeMutation.isPending
              ? 'Génération...'
              : hasInvitationCode
                ? 'Régénérer le code'
                : 'Générer le code'}
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-base-300 bg-base-100 px-4 py-4">
          <div className="text-xs uppercase tracking-[0.2em] text-base-content/50">Code actif</div>
          {hasInvitationCode ? (
            <div className="mt-2 text-2xl font-semibold tracking-[0.3em]">{invitationCode}</div>
          ) : (
            <div className="mt-2 space-y-2">
              <div className="text-lg font-semibold text-base-content/80">Aucun code généré pour le moment</div>
              <p className="text-sm text-base-content/70">
                Générez un code pour permettre aux transporteurs et points relais de demander un rattachement à votre agence.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-200/60 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">Demandes de rattachement</h3>
            <p className="text-sm text-base-content/70">
              Consultez et validez les demandes des transporteurs et points relais qui souhaitent rejoindre votre agence.
            </p>
          </div>
          <span className="badge badge-ghost">{pendingAttachmentRequests.length} en attente</span>
        </div>

        <div className="mt-4 space-y-3">
          {pendingAttachmentRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-base-300 bg-base-100 px-4 py-5 text-sm text-base-content/70">
              Aucune demande en attente pour le moment.
            </div>
          ) : (
            pendingAttachmentRequests.map((request) => (
              <div key={request.id} className="rounded-xl border border-base-300 bg-base-100 p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-medium">{request.actorName}</div>
                    <div className="text-sm text-base-content/70">
                      {request.actorType === 'TRANSPORTER' ? 'Transporteur' : 'Point relais'} · envoyée le{' '}
                      {new Date(request.createdAt).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-base-content/70">Code soumis : {request.submittedCode}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={rejectAttachmentRequestMutation.isPending}
                      onClick={() =>
                        rejectAttachmentRequest(
                          {
                            url: `${LOGISTICS_SERVICE_URL}/agencies/me/invitations/requests/${request.id}/reject`,
                            method: 'post',
                            values: {},
                          },
                          {
                            onSuccess: async () => {
                              await attachmentRequestsQuery.refetch();
                            },
                            onError: () => {
                              alert('Erreur lors du rejet de la demande');
                            },
                          },
                        )
                      }
                    >
                      Rejeter
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={approveAttachmentRequestMutation.isPending}
                      onClick={() =>
                        approveAttachmentRequest(
                          {
                            url: `${LOGISTICS_SERVICE_URL}/agencies/me/invitations/requests/${request.id}/approve`,
                            method: 'post',
                            values: {},
                          },
                          {
                            onSuccess: async () => {
                              await attachmentRequestsQuery.refetch();
                            },
                            onError: (error: any) => {
                              alert(error?.response?.data?.message || error?.message || "Erreur lors de l'approbation de la demande");
                            },
                          },
                        )
                      }
                    >
                      Approuver
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Informations générales</legend>
          <div className="mt-4 space-y-4">
            <div className="form-control">
              <label className="label"><span className="label-text font-medium">Nom *</span></label>
              <input type="text" name="name" className="input input-bordered w-full" defaultValue={currentAgency.name} required />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text font-medium">Description</span></label>
              <textarea name="description" className="textarea textarea-bordered w-full" defaultValue={currentAgency.description || ''} rows={3} />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text font-medium">Numéro de licence *</span></label>
              <input type="text" name="licenseNumber" className="input input-bordered w-full" defaultValue={currentAgency.licenseNumber || ''} required />
            </div>
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-base-300 p-5">
          <legend className="px-2 text-base font-semibold">Coordonnées</legend>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="form-control">
              <label className="label"><span className="label-text font-medium">Email *</span></label>
              <input type="email" name="email" className="input input-bordered w-full" defaultValue={currentAgency.email} required />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text font-medium">Téléphone *</span></label>
              <input type="text" name="phoneNumber" className="input input-bordered w-full" defaultValue={currentAgency.phoneNumber} required />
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

        <div className="rounded-2xl border border-base-300 bg-base-200/50 p-5">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-base-content/60">Activation</p>
              <div className="mt-2">
                <span className={`badge ${currentAgency.isActive ? 'badge-success' : 'badge-error'}`}>
                  {currentAgency.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <div>
              <p className="text-sm text-base-content/60">Statut KYC</p>
              <div className="mt-2">
                <span className={`badge ${agencyKycBadgeClass}`}>
                  {currentAgency.kycStatus === 'exempt' ? 'Activée B2B' : KYC_STATUS_LABELS[currentAgency.kycStatus]}
                </span>
              </div>
            </div>
            <div>
              <p className="text-sm text-base-content/60">Créée le</p>
              <p className="mt-2 font-medium text-base-content">{new Date(currentAgency.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary gap-2" disabled={isUpdating}>
            {isUpdating ? <span className="loading loading-spinner loading-sm" /> : <Save size={18} />}
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}
