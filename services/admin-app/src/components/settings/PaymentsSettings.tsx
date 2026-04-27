"use client";

import React, { useState, useEffect } from 'react';
import { getSettingsByService, initializeDefaults, SettingsByCategory } from '@/services/settings-service';
import { SettingCategorySection } from '@/components/settings/SettingCategorySection';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CreditCard, RefreshCw } from 'lucide-react';

interface PaymentsSettingsProps {
  onRefresh?: () => void;
}

export const PaymentsSettings: React.FC<PaymentsSettingsProps> = ({ onRefresh }) => {
  const [isInitializing, setIsInitializing] = useState(false);
  const [settings, setSettings] = useState<SettingsByCategory>({});
  const [isLoading, setIsLoading] = useState(true);
  const [pendingInitialization, setPendingInitialization] = useState<boolean | null>(null);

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

  const runInitialize = async (erase: boolean = false) => {
    setIsInitializing(true);
    try {
      await initializeDefaults('payments', erase);
      await loadSettings();
      alert('Paramètres de paiement initialisés avec succès');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur lors de l\'initialisation des paramètres');
    } finally {
      setIsInitializing(false);
      setPendingInitialization(null);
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
          onClick={() => setPendingInitialization(false)}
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
          onClick={() => setPendingInitialization(true)}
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
      <ConfirmDialog
        open={pendingInitialization !== null}
        title="Confirmer l’initialisation"
        message={
          pendingInitialization
            ? 'Tous les paramètres de paiement seront effacés puis réinitialisés. Cette action est irréversible.'
            : 'Les paramètres de paiement par défaut seront initialisés.'
        }
        confirmLabel={pendingInitialization ? 'Effacer et réinitialiser' : 'Initialiser'}
        busy={isInitializing}
        onCancel={() => setPendingInitialization(null)}
        onConfirm={() => void runInitialize(Boolean(pendingInitialization))}
      />
    </div>
  );
};
