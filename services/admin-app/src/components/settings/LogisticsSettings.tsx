"use client";

import React, { useState, useEffect } from 'react';
import { getSettingsByService, initializeDefaults, SettingsByCategory } from '@/services/settings-service';
import { SettingCategorySection } from '@/components/settings/SettingCategorySection';
import { PriceTiersEditor } from '@/components/settings/PriceTiersEditor';
import { Truck, RefreshCw } from 'lucide-react';
import { PriceTier } from '@/schemas/settings-schemas';

interface LogisticsSettingsProps {
  onRefresh?: () => void;
}

export const LogisticsSettings: React.FC<LogisticsSettingsProps> = ({ onRefresh }) => {
  const [isInitializing, setIsInitializing] = useState(false);
  const [settings, setSettings] = useState<SettingsByCategory>({});
  const [isLoading, setIsLoading] = useState(true);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const data = await getSettingsByService('logistics');
      setSettings(data);
      onRefresh?.();
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleInitialize = async (erase: boolean = false) => {
    if (!confirm(
      erase
        ? 'Êtes-vous sûr de vouloir réinitialiser tous les paramètres logistiques ? Cette action est irréversible.'
        : 'Initialiser les paramètres logistiques par défaut ?'
    )) {
      return;
    }

    setIsInitializing(true);
    try {
      await initializeDefaults('logistics', erase);
      await loadSettings();
      alert('Paramètres logistiques initialisés avec succès');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur lors de l\'initialisation des paramètres');
    } finally {
      setIsInitializing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  const pricingSettings = settings.pricing || {};
  const priceTiers = pricingSettings.INTRA_CITY_PRICE_TIERS_FCFA as PriceTier[] | undefined;

  return (
    <div>
      <div className="mb-4 flex gap-2">
        <button className="btn btn-sm btn-outline" onClick={loadSettings}>
          <RefreshCw size={16} />
          Actualiser
        </button>
        <button
          className="btn btn-sm btn-primary"
          onClick={() => handleInitialize(false)}
          disabled={isInitializing}
        >
          {isInitializing ? (
            <>
              <span className="loading loading-spinner loading-xs"></span>
              Initialisation...
            </>
          ) : (
            'Initialiser par défaut'
          )}
        </button>
        <button
          className="btn btn-sm btn-error"
          onClick={() => handleInitialize(true)}
          disabled={isInitializing}
        >
          {isInitializing ? (
            <>
              <span className="loading loading-spinner loading-xs"></span>
              Réinitialisation...
            </>
          ) : (
            'Effacer et réinitialiser'
          )}
        </button>
      </div>

      {/* Price Tiers Editor spécialisé */}
      {priceTiers && Array.isArray(priceTiers) && priceTiers.length > 0 ? (
        <div className="mb-8">
          <PriceTiersEditor
            initialTiers={priceTiers}
            onSave={loadSettings}
          />
        </div>
      ) : pricingSettings.INTRA_CITY_PRICE_TIERS_FCFA !== undefined ? (
        <div className="alert alert-warning mb-8">
          <span>Format de paliers de prix invalide. Veuillez contacter l&apos;administrateur.</span>
        </div>
      ) : null}

      {/* Autres catégories (exclure pricing et timestamp) */}
      {Object.entries(settings)
        .filter(([category]) => category !== 'pricing' && category !== 'timestamp')
        .sort(([categoryA], [categoryB]) => categoryA.localeCompare(categoryB)) // Tri alphabétique des catégories
        .map(([category, categorySettings]) => (
          <SettingCategorySection
            key={category}
            service="logistics"
            category={category}
            settings={categorySettings as Record<string, any>}
            onUpdate={loadSettings}
          />
        ))}

      {Object.keys(settings).filter(cat => cat !== 'pricing' && cat !== 'timestamp').length === 0 && !priceTiers && (
        <div className="alert alert-info">
          <span>Aucun paramètre logistique configuré</span>
        </div>
      )}
    </div>
  );
};
