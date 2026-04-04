"use client";

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useCustomMutation } from '@refinedev/core';
import { MainLayout } from '@/components/layout/main-layout';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { type AddressSelectionData } from '@lebonplan/shared-address-selector';
import { Building2, Save } from 'lucide-react';
import { GOOGLE_PROXY_BASE_URL, LOGISTICS_SERVICE_URL } from '@/config/services';
import { translations } from '@/utils/i18n';
import { getAgencyProfilePath } from '@/components/profile/profile-routes';
import { UserRole } from '@/models';
import { useSessionContextStore } from '@/stores/session-context.store';

export default function BecomeAgencyPage() {
  const { locale = 'fr' } = useParams();
  const t = translations[locale as 'fr' | 'en'];
  const setActiveContext = useSessionContextStore((state) => state.setActiveContext);
  const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
  const { mutate: registerAgency, mutation } = useCustomMutation();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    registerAgency(
      {
        url: `${LOGISTICS_SERVICE_URL}/agencies/register`,
        method: 'post',
        values: {
          name: (formData.get('name') as string) ?? '',
          description: (formData.get('description') as string) || undefined,
          phoneNumber: (formData.get('phoneNumber') as string) ?? '',
          email: (formData.get('email') as string) ?? '',
          address: selectedAddress?.displayAddress || '',
          city: selectedAddress?.city || '',
          licenseNumber: (formData.get('licenseNumber') as string) || undefined,
        },
      },
      {
        onSuccess: (data: unknown) => {
          const created = data as { id?: string };
          if (created?.id) {
            setActiveContext({
              activeRole: UserRole.AGENCY_OWNER,
              activeAgencyId: created.id,
              activeTransporterId: null,
              activeRelayPointId: null,
            });
            globalThis.window?.location.replace(getAgencyProfilePath(String(locale)));
            return;
          }
          globalThis.window?.location.replace(`/${locale}/session`);
        },
        onError: (error) => {
          console.error('Failed to create agency:', error);
          alert("Erreur lors de la création de l'agence");
        },
      },
    );
  };

  return (
    <MainLayout translations={t}>
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
        <div className="flex items-center gap-3">
          <Building2 size={32} className="text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Créer mon agence</h1>
            <p className="text-base-content/70">
              Configurez votre agence une première fois. Vous pourrez ensuite la modifier depuis votre profil.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-base-300 bg-base-100 p-6 shadow-sm">
          <fieldset className="rounded-2xl border border-base-300 p-5">
            <legend className="px-2 text-base font-semibold">Informations générales</legend>
            <div className="mt-4 space-y-4">
              <div className="form-control">
                <label className="label"><span className="label-text">Nom *</span></label>
                <input type="text" name="name" className="input input-bordered w-full" required />
              </div>
              <div className="form-control">
                <label className="label"><span className="label-text">Description</span></label>
                <textarea name="description" className="textarea textarea-bordered w-full" rows={3} />
              </div>
              <div className="form-control">
                <label className="label"><span className="label-text">Numéro de licence</span></label>
                <input type="text" name="licenseNumber" className="input input-bordered w-full" />
              </div>
            </div>
          </fieldset>

          <fieldset className="rounded-2xl border border-base-300 p-5">
            <legend className="px-2 text-base font-semibold">Coordonnées</legend>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="form-control">
                <label className="label"><span className="label-text">Email *</span></label>
                <input type="email" name="email" className="input input-bordered w-full" required />
              </div>
              <div className="form-control">
                <label className="label"><span className="label-text">Téléphone *</span></label>
                <input type="text" name="phoneNumber" className="input input-bordered w-full" required />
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

          <div className="flex justify-end">
            <button type="submit" className="btn btn-primary gap-2" disabled={mutation.isPending}>
              {mutation.isPending ? <span className="loading loading-spinner loading-sm" /> : <Save size={18} />}
              Créer l’agence
            </button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
