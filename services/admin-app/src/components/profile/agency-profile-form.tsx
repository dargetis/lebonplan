"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { Building2, Save } from 'lucide-react';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { type AddressSelectionData } from '@lebonplan/shared-address-selector';
import { GOOGLE_PROXY_BASE_URL, LOGISTICS_SERVICE_URL } from '@/config/services';
import type { Agency } from '@/models';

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
  const agencyReady = currentAgency.kycStatus === 'approved' || currentAgency.kycStatus === 'exempt';
  const agencyKycBadgeClass =
    currentAgency.kycStatus === 'approved' || currentAgency.kycStatus === 'exempt'
      ? 'badge-success'
      : currentAgency.kycStatus === 'rejected'
        ? 'badge-error'
        : 'badge-warning';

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
            Votre agence n’est pas encore exploitable dans les flows métier. Déposez le contrat signé dans l’onglet KYC puis attendez
            que l’admin la passe à l’état exempt.
          </span>
        </div>
      ) : null}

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
                <span className={`badge ${agencyKycBadgeClass}`}>{currentAgency.kycStatus}</span>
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
