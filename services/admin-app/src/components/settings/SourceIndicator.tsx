"use client";

import React from 'react';

interface SourceIndicatorProps {
  source?: 'db' | 'env' | 'default';
  className?: string;
}

export const SourceIndicator: React.FC<SourceIndicatorProps> = ({ source = 'default', className = '' }) => {
  const getConfig = () => {
    switch (source) {
      case 'db':
        return {
          label: 'Base de données',
          color: 'badge-success',
          tooltip: 'Valeur stockée en base de données (priorité la plus haute)',
        };
      case 'env':
        return {
          label: 'Variable ENV',
          color: 'badge-warning',
          tooltip: 'Valeur depuis variable d\'environnement',
        };
      default:
        return {
          label: 'Valeur par défaut',
          color: 'badge-neutral',
          tooltip: 'Valeur par défaut du système',
        };
    }
  };

  const config = getConfig();

  return (
    <div className={`tooltip tooltip-top ${className}`} data-tip={config.tooltip}>
      <span className={`badge badge-sm ${config.color}`}>{config.label}</span>
    </div>
  );
};
