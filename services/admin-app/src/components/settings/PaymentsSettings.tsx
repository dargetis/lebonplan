"use client";

import React, { useState, useEffect } from 'react';
import { getSettingsByService, initializeDefaults, SettingsByCategory } from '@/services/settings-service';
import { SettingCategorySection } from '@/components/settings/SettingCategorySection';
import { CreditCard, RefreshCw } from 'lucide-react';

interface PaymentsSettingsProps {
  onRefresh?: () => void;
}

export const PaymentsSettings: React.FC<PaymentsSettingsProps> = ({ onRefresh }) => {
  const [isInitializing, setIsInitializing] = useState(false);
  const [settings, setSettings] = useState<SettingsByCategory>({});
  const [isLoading, setIsLoading] = useState(true);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const data = await getSettingsByService('payments');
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
        ? 'Êtes-vous sûr de vouloir réinitialiser tous les paramètres de paiement ? Cette action est irréversible.'
        : 'Initialiser les paramètres de paiement par défaut ?'
    )) {
      return;
    }

    setIsInitializing(true);
    try {
      await initializeDefaults('payments', erase);
      await loadSettings();
      alert('Paramètres de paiement initialisés avec succès');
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

      {Object.keys(settings).filter(cat => cat !== 'timestamp').length === 0 ? (
        <div className="alert alert-info">
          <span>Aucun paramètre de paiement configuré</span>
        </div>
      ) : (
        Object.entries(settings)
          .filter(([category]) => category !== 'timestamp')
          .sort(([categoryA], [categoryB]) => categoryA.localeCompare(categoryB)) // Tri alphabétique des catégories
          .map(([category, categorySettings]) => (
            <SettingCategorySection
              key={category}
              service="payments"
              category={category}
              settings={categorySettings as Record<string, any>}
              onUpdate={loadSettings}
            />
          ))
      )}
    </div>
  );
};
