"use client";

import React, { useState, useEffect } from 'react';
import { getSettingsByService, initializeDefaults, SettingsByCategory } from '@/services/settings-service';
import { SettingCategorySection } from '@/components/settings/SettingCategorySection';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { RefreshCw } from 'lucide-react';

interface LogisticsSettingsProps {
  onRefresh?: () => void;
}

export const LogisticsSettings: React.FC<LogisticsSettingsProps> = ({ onRefresh }) => {
  const [isInitializing, setIsInitializing] = useState(false);
  const [settings, setSettings] = useState<SettingsByCategory>({});
  const [isLoading, setIsLoading] = useState(true);
  const [pendingInitialization, setPendingInitialization] = useState<boolean | null>(null);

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

  const runInitialize = async (erase: boolean = false) => {
    setIsInitializing(true);
    try {
      await initializeDefaults('logistics', erase);
      await loadSettings();
      alert('Paramètres logistiques initialisés avec succès');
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

      {/* Autres catégories (exclure pricing legacy et timestamp) */}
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

      {Object.keys(settings).filter(cat => cat !== 'pricing' && cat !== 'timestamp').length === 0 && (
        <div className="alert alert-info">
          <span>Aucun paramètre logistique configuré</span>
        </div>
      )}
      <ConfirmDialog
        open={pendingInitialization !== null}
        title="Confirmer l’initialisation"
        message={
          pendingInitialization
            ? 'Tous les paramètres logistiques seront effacés puis réinitialisés. Cette action est irréversible.'
            : 'Les paramètres logistiques par défaut seront initialisés.'
        }
        confirmLabel={pendingInitialization ? 'Effacer et réinitialiser' : 'Initialiser'}
        busy={isInitializing}
        onCancel={() => setPendingInitialization(null)}
        onConfirm={() => void runInitialize(Boolean(pendingInitialization))}
      />
    </div>
  );
};
