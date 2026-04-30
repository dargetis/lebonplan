"use client";

import React, { useState, useEffect } from 'react';
import { PriceTier, priceTiersSchema } from '@/schemas/settings-schemas';
import { updateSetting } from '@/services/settings-service';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';

const MASS_GRAMS_CONFIG: QuantityWithUnitConfig = {
  returnUnit: 'g',
  units: [
    { id: 't', shortLabel: 't', longLabel: 'tonne(s)', factorToBase: 1000000 },
    { id: 'kg', shortLabel: 'kg', longLabel: 'kilogramme(s)', factorToBase: 1000 },
    { id: 'g', shortLabel: 'g', longLabel: 'gramme(s)', factorToBase: 1 },
  ],
};

interface PriceTiersEditorProps {
  initialTiers: PriceTier[];
  onSave?: () => void;
}

export const PriceTiersEditor: React.FC<PriceTiersEditorProps> = ({ initialTiers, onSave }) => {
  const [tiers, setTiers] = useState<PriceTier[]>(initialTiers);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [previewWeightGrams, setPreviewWeightGrams] = useState<number>(1000);

  useEffect(() => {
    setTiers(initialTiers);
  }, [initialTiers]);

  const validateTiers = (tiersToValidate: PriceTier[]): string | null => {
    try {
      priceTiersSchema.parse(tiersToValidate);
      return null;
    } catch (err: any) {
      if (err.errors && err.errors[0]) {
        return err.errors[0].message;
      }
      return 'Structure de paliers invalide';
    }
  };

  const handleTierChange = (index: number, field: keyof PriceTier, value: any) => {
    const newTiers = [...tiers];
    if (field === 'maxWeightGrams' && value === '') {
      newTiers[index] = { ...newTiers[index], maxWeightGrams: null };
    } else if (field === 'maxWeightGrams') {
      newTiers[index] = { ...newTiers[index], maxWeightGrams: Number(value) };
    } else {
      newTiers[index] = { ...newTiers[index], [field]: Number(value) };
    }
    setTiers(newTiers);
    setError(validateTiers(newTiers));
  };

  const handleAddTier = () => {
    const lastTier = tiers[tiers.length - 1];
    const newTier: PriceTier = {
      minWeightGrams: lastTier.maxWeightGrams || 0,
      maxWeightGrams: null,
      pricePerKm: lastTier.pricePerKm,
    };
    // Mettre à jour le dernier tier pour avoir un maxWeightGrams
    const updatedTiers = [...tiers];
    updatedTiers[updatedTiers.length - 1] = {
      ...lastTier,
      maxWeightGrams: lastTier.maxWeightGrams || 10000,
    };
    setTiers([...updatedTiers, newTier]);
  };

  const handleRemoveTier = (index: number) => {
    if (tiers.length <= 1) {
      setError('Il doit y avoir au moins un palier');
      return;
    }
    const newTiers = tiers.filter((_, i) => i !== index);
    setTiers(newTiers);
    setError(validateTiers(newTiers));
  };

  const handleSave = async () => {
    const validationError = validateTiers(tiers);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await updateSetting('logistics', 'INTRA_CITY_PRICE_TIERS_FCFA', tiers, 'pricing');
      onSave?.();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  const calculatePriceForWeight = (weightGrams: number): number | null => {
    const tier = tiers.find(
      (t) =>
        weightGrams >= t.minWeightGrams &&
        (t.maxWeightGrams === null || weightGrams < t.maxWeightGrams)
    );
    if (!tier) return null;
    // On retourne juste le prix par km, pas le prix total (qui nécessite la distance)
    return tier.pricePerKm;
  };

  return (
    <div className="card bg-base-100 shadow-md">
      <div className="card-body">
        <h3 className="card-title text-lg mb-4">Paliers de Prix Intra-Ville</h3>
        <p className="text-sm text-base-content/70 mb-4">
          Configurez les tarifs par kilomètre selon le poids de la livraison
        </p>

        <div className="overflow-x-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Poids Min</th>
                <th>Poids Max</th>
                <th>Prix/km (FCFA)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier, index) => (
                <tr key={index}>
                  <td className="min-w-[140px]">
                      <QuantityWithUnitInput
                      config={MASS_GRAMS_CONFIG}
                      value={tier.minWeightGrams}
                      onChange={(v) => handleTierChange(index, 'minWeightGrams', v ?? 0)}
                      min={0}
                      step={100}
                      className="!mb-0"
                    />
                  </td>
                  <td className="min-w-[140px]">
                    <QuantityWithUnitInput
                      config={MASS_GRAMS_CONFIG}
                      value={tier.maxWeightGrams}
                      onChange={(v) => handleTierChange(index, 'maxWeightGrams', v)}
                      min={tier.minWeightGrams}
                      step={100}
                      placeholder={index === tiers.length - 1 ? '∞' : undefined}
                      disabled={index === tiers.length - 1}
                      className="!mb-0"
                    />
                    {index === tiers.length - 1 && (
                      <span className="text-xs text-base-content/50 ml-2">(illimité)</span>
                    )}
                  </td>
                  <td>
                    <input
                      type="number"
                      value={tier.pricePerKm}
                      onChange={(e) => handleTierChange(index, 'pricePerKm', e.target.value)}
                      className="input input-bordered input-sm w-32"
                      min="1"
                      step="1"
                    />
                  </td>
                  <td>
                    {tiers.length > 1 && (
                      <button
                        className="btn btn-sm btn-error"
                        onClick={() => handleRemoveTier(index)}
                      >
                        Supprimer
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex gap-2">
          <button className="btn btn-sm btn-primary" onClick={handleAddTier}>
            + Ajouter un palier
          </button>
        </div>

        {error && (
          <div className="alert alert-error mt-4">
            <span>{error}</span>
          </div>
        )}

        {/* Preview */}
        <div className="mt-6 p-4 bg-base-200 rounded-lg">
          <h4 className="font-semibold mb-4">Aperçu du calcul</h4>
          <div className="flex gap-4 flex-wrap items-end">
            <div className="min-w-[180px]">
              <QuantityWithUnitInput
                config={MASS_GRAMS_CONFIG}
                label="Poids"
                value={previewWeightGrams}
                onChange={(v) => setPreviewWeightGrams(v ?? 0)}
                min={0}
                step={100}
                renderBelowLabel={({ longLabel }) => <>Poids en {longLabel}</>}
              />
            </div>
            <div className="flex flex-col justify-end">
              <div className="text-sm text-base-content/70 mb-1">Prix par km</div>
              <div className="text-2xl font-bold">
                {calculatePriceForWeight(previewWeightGrams)?.toLocaleString() || 'N/A'} FCFA
              </div>
            </div>
          </div>
        </div>

        <div className="card-actions justify-end mt-4">
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving || !!error}
          >
            {isSaving ? (
              <>
                <span className="loading loading-spinner loading-xs"></span>
                Sauvegarde...
              </>
            ) : (
              'Enregistrer les paliers'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
