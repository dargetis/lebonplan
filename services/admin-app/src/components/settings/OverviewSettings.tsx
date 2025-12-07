"use client";

import React from 'react';

interface OverviewSettingsProps {
  onRefresh?: () => void;
  onTabChange?: (tab: 'payments' | 'logistics') => void;
}

export const OverviewSettings: React.FC<OverviewSettingsProps> = ({ onTabChange }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          className="card bg-base-200 border-2 border-transparent hover:border-primary cursor-pointer transition-all duration-200"
          onClick={() => onTabChange?.('payments')}
        >
          <div className="card-body">
            <h2 className="card-title">💳 Paramètres Paiements</h2>
            <p>Configurez les paramètres liés aux paiements, aux tentatives de paiement, et aux fenêtres de traitement.</p>
            <div className="card-actions justify-end mt-4">
              <div className="badge badge-primary">Service actif</div>
            </div>
          </div>
        </div>

        <div
          className="card bg-base-200 border-2 border-transparent hover:border-primary cursor-pointer transition-all duration-200"
          onClick={() => onTabChange?.('logistics')}
        >
          <div className="card-body">
            <h2 className="card-title">🚚 Paramètres Logistiques</h2>
            <p>Configurez les paramètres de logistique, les paliers de prix, et les intégrations Google Maps.</p>
            <div className="card-actions justify-end mt-4">
              <div className="badge badge-primary">Service actif</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
