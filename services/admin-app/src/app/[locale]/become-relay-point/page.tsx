"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { useGetIdentity, useCustomMutation } from "@refinedev/core";
import { MainLayout } from "@/components/layout/main-layout";
import { translations } from "@/utils/i18n";
import { AddressSelectorField } from "@/components/ui/address-selector-field";
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from "@/components/ui/quantity-with-unit-input";
import { MapPin } from "lucide-react";
import { LOGISTICS_SERVICE_URL, GOOGLE_PROXY_BASE_URL } from "@/config/services";
import type { AddressSelectionData } from "@lebonplan/shared-address-selector";
import { UserRole } from "@/models";
import { getRelayProfilePath } from "@/components/profile/profile-routes";
import { useSessionContextStore } from "@/stores/session-context.store";

const MASS_G_CONFIG: QuantityWithUnitConfig = {
  returnUnit: "g",
  units: [
    { id: "kg", shortLabel: "kg", longLabel: "kilogramme(s)", factorToBase: 1000 },
    { id: "g", shortLabel: "g", longLabel: "gramme(s)", factorToBase: 1 },
  ],
};
const LENGTH_CM_CONFIG: QuantityWithUnitConfig = {
  returnUnit: "cm",
  units: [
    { id: "m", shortLabel: "m", longLabel: "mètre(s)", factorToBase: 100 },
    { id: "dm", shortLabel: "dm", longLabel: "décimètre(s)", factorToBase: 10 },
    { id: "cm", shortLabel: "cm", longLabel: "centimètre(s)", factorToBase: 1 },
    { id: "mm", shortLabel: "mm", longLabel: "millimètre(s)", factorToBase: 0.1 },
  ],
};

export default function BecomeRelayPointPage() {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"];
  const setActiveContext = useSessionContextStore((state) => state.setActiveContext);
  const { data: identity } = useGetIdentity<{ id: string }>();
  const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
  const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
  const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
  const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);

  const { mutate: becomeRelayPoint, mutation } = useCustomMutation();
  const isLoading = mutation.isPending;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!identity?.id) return;
    if (selectedAddress?.latitude == null || selectedAddress?.longitude == null) {
      alert("Veuillez sélectionner une adresse avec coordonnées (carte).");
      return;
    }
    const formData = new FormData(e.currentTarget);
    const address = selectedAddress.displayAddress ?? selectedAddress.formattedAddress ?? "";
    const city = selectedAddress.city ?? "";
    const latitude = String(selectedAddress.latitude);
    const longitude = String(selectedAddress.longitude);

    const payload = {
      representantId: identity.id,
      name: (formData.get("name") as string) ?? "",
      address,
      city,
      latitude,
      longitude,
      capacityWeightGrams: Number(formData.get("capacityWeightGrams")),
      capacityHeightCm: Number(formData.get("capacityHeightCm")),
      capacityWidthCm: Number(formData.get("capacityWidthCm")),
      contactPerson: (formData.get("contactPerson") as string) || undefined,
      contactPhone: (formData.get("contactPhone") as string) || undefined,
      contactEmail: (formData.get("contactEmail") as string) || undefined,
      openingHours: (formData.get("openingHours") as string) || undefined,
      specialInstructions: (formData.get("specialInstructions") as string) || undefined,
    };

    becomeRelayPoint(
      {
        url: `${LOGISTICS_SERVICE_URL}/relay-points/become`,
        method: "post",
        values: payload,
      },
      {
        onSuccess: (data: unknown) => {
          const created = data as { id?: string };
          if (created?.id) {
            setActiveContext({
              activeRole: UserRole.RELAY_POINT_REPRESENTATIVE,
              activeAgencyId: null,
              activeTransporterId: null,
              activeRelayPointId: created.id,
            });
            globalThis.window?.location.replace(getRelayProfilePath(String(locale)));
            return;
          }
          globalThis.window?.location.replace(`/${locale}/session`);
        },
        onError: () => {
          alert(t.common?.update ? "Erreur lors de la création." : "Error creating relay point.");
        },
      }
    );
  };

  if (!identity) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-base-content/70">{t.session?.loading ?? "Chargement..."}</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout translations={t}>
      <div className="max-w-2xl mx-auto py-8 px-4">
        <div className="flex items-center gap-3 mb-6">
          <MapPin size={32} className="text-primary" />
          <h1 className="text-2xl font-bold">Devenir point relais</h1>
        </div>
        <p className="text-base-content/80 mb-6">
          Vous avez le rôle point relais mais aucun point relais ne vous est encore associé.
          Renseignez les informations ci-dessous pour créer votre profil point relais.
        </p>

        <form onSubmit={handleSubmit} className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body space-y-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Informations de base</h4>
              <div className="form-control">
                <label htmlFor="become-relay-name" className="label"><span className="label-text">Nom du point relais *</span></label>
                <input id="become-relay-name" type="text" name="name" className="input input-bordered w-full" required />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Adresse</h4>
              <AddressSelectorField
                value={selectedAddress}
                onChange={setSelectedAddress}
                label="Adresse *"
                required
                googleBaseUrl={GOOGLE_PROXY_BASE_URL}
                className="w-full"
                showLabel
              />
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Capacité</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <QuantityWithUnitInput
                  config={MASS_G_CONFIG}
                  label="Capacité poids *"
                  name="capacityWeightGrams"
                  value={capacityWeightGrams}
                  onChange={setCapacityWeightGrams}
                  min={1}
                  required
                  renderBelowLabel={({ longLabel }) => <>Poids en {longLabel}</>}
                />
                <QuantityWithUnitInput
                  config={LENGTH_CM_CONFIG}
                  label="Hauteur max *"
                  name="capacityHeightCm"
                  value={capacityHeightCm}
                  onChange={setCapacityHeightCm}
                  min={1}
                  required
                  renderBelowLabel={({ longLabel }) => <>Hauteur en {longLabel}</>}
                />
                <QuantityWithUnitInput
                  config={LENGTH_CM_CONFIG}
                  label="Largeur max *"
                  name="capacityWidthCm"
                  value={capacityWidthCm}
                  onChange={setCapacityWidthCm}
                  min={1}
                  required
                  renderBelowLabel={({ longLabel }) => <>Largeur en {longLabel}</>}
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Contact</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label htmlFor="become-relay-contact-person" className="label"><span className="label-text">Personne de contact</span></label>
                  <input id="become-relay-contact-person" type="text" name="contactPerson" className="input input-bordered w-full" />
                </div>
                <div className="form-control">
                  <label htmlFor="become-relay-contact-phone" className="label"><span className="label-text">Téléphone</span></label>
                  <input id="become-relay-contact-phone" type="text" name="contactPhone" className="input input-bordered w-full" />
                </div>
                <div className="form-control md:col-span-2">
                  <label htmlFor="become-relay-contact-email" className="label"><span className="label-text">Email</span></label>
                  <input id="become-relay-contact-email" type="email" name="contactEmail" className="input input-bordered w-full" />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Horaires et instructions</h4>
              <div className="form-control">
                <label htmlFor="become-relay-opening-hours" className="label"><span className="label-text">Horaires d&apos;ouverture</span></label>
                <input id="become-relay-opening-hours" type="text" name="openingHours" className="input input-bordered w-full" placeholder="Lu-Ve: 8h-19h, Sa: 9h-17h" />
              </div>
              <div className="form-control">
                <label htmlFor="become-relay-special-instructions" className="label"><span className="label-text">Instructions spéciales</span></label>
                <textarea id="become-relay-special-instructions" name="specialInstructions" className="textarea textarea-bordered w-full" rows={2} placeholder="Ex: Sonner à l'entrée de service" />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <button type="submit" className="btn btn-primary" disabled={isLoading}>
                {isLoading ? <span className="loading loading-spinner loading-sm" /> : t.common?.add ?? "Créer"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
