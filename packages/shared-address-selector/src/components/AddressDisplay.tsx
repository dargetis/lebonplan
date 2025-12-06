'use client';

import React from 'react';
import { Edit, MapPin } from 'lucide-react';
import { AddressSelectionData } from '../types/address-selection.types';

export interface AddressDisplayProps {
  address: AddressSelectionData | null;
  onEdit: () => void;
  className?: string;
}

/**
 * Component to display an address with edit option
 * Shows displayAddress or formattedAddress and a button to open the modal
 */
export const AddressDisplay: React.FC<AddressDisplayProps> = ({
  address,
  onEdit,
  className = '',
}) => {
  if (!address) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <MapPin size={16} className="text-base-content/50" />
        <span className="text-base-content/50">Aucune adresse sélectionnée</span>
        <button className="btn btn-sm btn-ghost ml-auto" onClick={onEdit}>
          <Edit size={14} />
          Sélectionner
        </button>
      </div>
    );
  }

  const displayText = address.displayAddress || address.formattedAddress;

  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <MapPin size={18} className="text-primary mt-1 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium break-words">{displayText}</p>
        {address.isCustomDisplayAddress && (
          <p className="text-xs text-base-content/60 mt-1">
            Adresse personnalisée
          </p>
        )}
        <p className="text-xs text-base-content/60 mt-1">
          Précision: ±{Math.round(address.accuracy)} m
          {address.type === 'google_place' && ' (Google Places)'}
          {address.type === 'gps' && ' (GPS)'}
        </p>
      </div>
      <button className="btn btn-sm btn-ghost flex-shrink-0" onClick={onEdit}>
        <Edit size={14} />
        Modifier
      </button>
    </div>
  );
};



