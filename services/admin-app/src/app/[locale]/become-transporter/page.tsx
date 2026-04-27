"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { useGetIdentity, useCustomMutation } from "@refinedev/core";
import { MainLayout } from "@/components/layout/main-layout";
import { translations } from "@/utils/i18n";
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from "@/components/ui/quantity-with-unit-input";
import { Truck } from "lucide-react";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import { TransporterType } from "@/models";
import { refreshAuthSession } from "@/utils/refresh-auth-session";
import { TransporterZonesSelector } from "@/components/logistics/transporter-zones-selector";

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

const TRANSPORTER_TYPES: TransporterType[] = ["TAXI", "MOTO", "VELO", "CARGO", "BUS", "CAMION"];

const TYPE_LABELS: Record<TransporterType, string> = {
  TAXI: "Taxi",
  MOTO: "Moto",
  VELO: "Vélo",
  CARGO: "Cargo / Fourgon",
  BUS: "Bus / Minibus",
  CAMION: "Camion",
};

export default function BecomeTransporterPage() {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"];
  const { data: identity } = useGetIdentity<{ id: string }>();
  const [capacityWeightGrams, setCapacityWeightGrams] = useState<number | null>(null);
  const [capacityHeightCm, setCapacityHeightCm] = useState<number | null>(null);
  const [capacityWidthCm, setCapacityWidthCm] = useState<number | null>(null);
  const [zones, setZones] = useState<string[]>([]);

  const { mutate: becomeTransporter, mutation } = useCustomMutation();
  const isLoading = mutation.isPending;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!identity?.id) return;
    const formData = new FormData(e.currentTarget);
    const payload = {
      representantId: identity.id,
      name: (formData.get("name") as string) ?? "",
      type: (formData.get("type") as string) ?? "",
      capacityWeightGrams: Number(formData.get("capacityWeightGrams")),
      capacityHeightCm: Number(formData.get("capacityHeightCm")),
      capacityWidthCm: Number(formData.get("capacityWidthCm")),
      zones: ((formData.get("zones") as string) ?? "").split(",").map((s) => s.trim()).filter(Boolean),
      phoneNumber: (formData.get("phoneNumber") as string) ?? "",
      email: (formData.get("email") as string) || undefined,
      licenseNumber: (formData.get("licenseNumber") as string) || undefined,
      vehicleInfo: (formData.get("vehicleInfo") as string) || undefined,
    };

    becomeTransporter(
      {
        url: `${LOGISTICS_SERVICE_URL}/transporters/become`,
        method: "post",
        values: payload,
      },
      {
        onSuccess: async () => {
          await refreshAuthSession();
          globalThis.window?.location.replace(`/${locale}/session`);
        },
        onError: () => {
          alert(t.common.update ? "Erreur lors de la création." : "Error creating transporter.");
        },
      }
    );
  };

  if (!identity) {
    return (
      <MainLayout translations={t}>
        <div className="flex items-center justify-center h-96">
          <p className="text-base-content/70">{t.session.loading}</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout translations={t}>
      <div className="max-w-2xl mx-auto py-8 px-4">
        <div className="flex items-center gap-3 mb-6">
          <Truck size={32} className="text-primary" />
          <h1 className="text-2xl font-bold">Devenir transporteur</h1>
        </div>
        <p className="text-base-content/80 mb-6">
          Renseignez vos informations pour commencer à livrer sur la plateforme. Une fois votre profil créé, vous pourrez envoyer vos documents d'identité pour que votre compte soit validé.
        </p>

        <form onSubmit={handleSubmit} className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body space-y-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Informations de base</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label htmlFor="become-transporter-name" className="label"><span className="label-text">Nom *</span></label>
                  <input id="become-transporter-name" type="text" name="name" className="input input-bordered w-full" required />
                </div>
                <div className="form-control">
                  <label htmlFor="become-transporter-type" className="label"><span className="label-text">Type *</span></label>
                  <select id="become-transporter-type" name="type" className="select select-bordered w-full" required>
                    <option value="">Sélectionner un type</option>
                    {TRANSPORTER_TYPES.map((type) => (
                      <option key={type} value={type}>{TYPE_LABELS[type]}</option>
                    ))}
                  </select>
                </div>
              </div>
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
                <div className="form-control md:col-span-2">
                  <label className="label"><span className="label-text">Villes desservies *</span></label>
                  <p className="text-xs text-base-content/60 mb-2">Indiquez les villes dans lesquelles vous effectuez des livraisons.</p>
                  <TransporterZonesSelector value={zones} onChange={setZones} name="zones" />
                  {zones.length === 0 && <p className="text-xs text-error mt-1">Ajoutez au moins une ville.</p>}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Contact</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label htmlFor="become-transporter-phone" className="label"><span className="label-text">Téléphone *</span></label>
                  <input id="become-transporter-phone" type="text" name="phoneNumber" className="input input-bordered w-full" required />
                </div>
                <div className="form-control">
                  <label htmlFor="become-transporter-email" className="label"><span className="label-text">Email</span></label>
                  <input id="become-transporter-email" type="email" name="email" className="input input-bordered w-full" />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-base border-b pb-2">Informations véhicule</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label htmlFor="become-transporter-license" className="label"><span className="label-text">Numéro de licence</span></label>
                  <input id="become-transporter-license" type="text" name="licenseNumber" className="input input-bordered w-full" />
                </div>
                <div className="form-control">
                  <label htmlFor="become-transporter-vehicle" className="label"><span className="label-text">Info véhicule</span></label>
                  <input id="become-transporter-vehicle" type="text" name="vehicleInfo" className="input input-bordered w-full" />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <button type="submit" className="btn btn-primary" disabled={isLoading}>
                {isLoading ? <span className="loading loading-spinner loading-sm" /> : t.common.add}
              </button>
            </div>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
