'use client';

import React from 'react';
import { Edit, MapPin } from 'lucide-react';
import { AddressSelectionData } from '../types/address-selection.types';

export interface AddressDisplayProps {
  address: AddressSelectionData | null;
  onEdit: () => void;
  className?: string;
  /** Afficher ou masquer l'adresse Google formatée quand l'adresse est personnalisée */
  showFormattedAddress?: boolean;
}

/**
 * Component to display an address with edit option
 * Shows displayAddress or formattedAddress and a button to open the modal
 */
export const AddressDisplay: React.FC<AddressDisplayProps> = ({
  address,
  onEdit,
  className = '',
  showFormattedAddress = true,
}) => {
  if (!address) {
    return (
      <div className={`flex items-center gap-3 p-4 border border-dashed border-base-300 rounded-lg bg-base-50 ${className}`}>
        <MapPin size={18} className="text-base-content/40 flex-shrink-0" />
        <span className="text-base-content/60 flex-1">Aucune adresse sélectionnée</span>
        <button
          type="button"
          className="btn btn-sm btn-primary flex-shrink-0 transition-all hover:scale-[1.02] active:scale-[0.98]"
          onClick={onEdit}
        >
          <Edit size={14} />
          Sélectionner
        </button>
      </div>
    );
  }

  const displayText = address.displayAddress || address.formattedAddress;
  const isCustom = address.isCustomDisplayAddress && address.displayAddress !== address.formattedAddress;

  return (
    <div className={`flex items-start gap-4 p-4 border border-base-300 rounded-lg bg-base-100 shadow-sm ${className}`}>
      <MapPin size={20} className="text-primary mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-base font-medium text-base-content break-words leading-relaxed">
          {displayText}
        </p>
        {isCustom && showFormattedAddress && address.formattedAddress && (
          <p className="text-xs text-base-content/50 mt-2 italic leading-relaxed border-l-2 border-primary/30 pl-2">
            {address.formattedAddress}
          </p>
        )}
      </div>
      <button
        type="button"
        className="btn btn-sm btn-ghost flex-shrink-0 transition-all hover:scale-[1.05] active:scale-[0.95]"
        onClick={onEdit}
        aria-label="Modifier l'adresse"
      >
        <Edit size={16} />
        <span className="hidden sm:inline ml-1">Modifier</span>
      </button>
    </div>
  );
};



