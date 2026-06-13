"use client";

import React from 'react';
import { SettingCard } from './SettingCard';
import { SettingsService } from '@/services/settings-service';

interface SettingCategorySectionProps {
  service: SettingsService;
  category: string;
  settings: Record<string, any>;
  categoryDescription?: string;
  onUpdate?: () => void;
}

export const SettingCategorySection: React.FC<SettingCategorySectionProps> = ({
  service,
  category,
  settings,
  categoryDescription,
  onUpdate,
}) => {
  const categoryLabels: Record<string, string> = {
    payments: 'Paiements',
    webhooks: 'Webhooks',
    service_status: 'Statut des Services',
    general: 'Général',
    pricing: 'Tarification',
    fulfillment: 'Modes de remise',
    google: 'Google Maps',
    distance: 'Distance',
    wallet: 'Portefeuille (Wallet)',
    promotions: 'Promotions',
  };

  const categoryDescriptions: Record<string, string> = {
    payments: 'Paramètres de paiement et commission',
    webhooks: 'Configuration des webhooks',
    service_status: 'Activation/désactivation des services de paiement',
    pricing: 'Configuration des tarifs de livraison',
    fulfillment: 'Activation des remises en main propre et de la logistique',
    google: 'Configuration Google Maps API',
    distance: 'Paramètres de calcul de distance',
    wallet: 'Paiement par solde et montant minimum de retrait (en FCFA)',
    promotions: 'Bonus 1er achat, barre publicitaire défilante et activation des promotions',
  };

  const label = categoryLabels[category] || category;
  const description = categoryDescription || categoryDescriptions[category] || '';

  if (Object.keys(settings).length === 0) {
    return null;
  }

  return (
    <div className="card bg-base-100 shadow-md mb-4">
      <div className="card-body">
        <div className="collapse collapse-arrow bg-base-200">
          <input type="checkbox" defaultChecked />
          <div className="collapse-title text-xl font-medium">
            {label}
            {description && <span className="text-sm font-normal text-base-content/70 ml-2">- {description}</span>}
          </div>
          <div className="collapse-content">
            <div className="space-y-4 mt-4">
              {Object.entries(settings)
                .filter(([key]) => key !== 'timestamp')
                .sort(([keyA], [keyB]) => keyA.localeCompare(keyB)) // Tri alphabétique
                .map(([key, value]) => (
                  <SettingCard
                    key={key}
                    service={service}
                    settingKey={key}
                    value={value}
                    category={category}
                    source="db" // Par défaut, on assume DB car récupéré depuis l'API
                    onUpdate={onUpdate}
                  />
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
