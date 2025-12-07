'use client';

import React, { useState, useEffect } from 'react';
import { AddressSelectionData } from '../types/address-selection.types';

export interface AddressConfirmationScreenProps {
  address: AddressSelectionData;
  onConfirm: (displayAddress: string) => void;
  onBack: () => void;
  displayAddress?: string;
  onDisplayAddressChange?: (address: string) => void;
}

/**
 * Screen for confirming and editing the display address
 * Shows formatted address and allows editing the displayAddress
 */
export const AddressConfirmationScreen: React.FC<AddressConfirmationScreenProps> = ({
  address,
  onConfirm,
  onBack,
  displayAddress: controlledDisplayAddress,
  onDisplayAddressChange,
}) => {
  const [internalDisplayAddress, setInternalDisplayAddress] = useState(address.displayAddress || address.formattedAddress);

  // Use controlled value if provided, otherwise use internal state
  const displayAddress = controlledDisplayAddress !== undefined ? controlledDisplayAddress : internalDisplayAddress;
  const setDisplayAddress = onDisplayAddressChange || setInternalDisplayAddress;

  useEffect(() => {
    if (controlledDisplayAddress === undefined) {
      setInternalDisplayAddress(address.displayAddress || address.formattedAddress);
    }
  }, [address, controlledDisplayAddress]);

  const isCustom = displayAddress !== address.formattedAddress;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-base-content/70 leading-relaxed">
          Vérifiez et modifiez si nécessaire l'adresse d'affichage. L'adresse formatée de Google est affichée en référence.
        </p>
      </div>

      <div className="form-control w-full">
        <label className="label pb-2">
          <span className="label-text font-medium text-base">Adresse formatée (Google)</span>
        </label>
        <textarea
          className="textarea textarea-bordered w-full bg-base-200 text-base-content/70 resize-none focus:outline-none"
          rows={2}
          readOnly
          value={address.formattedAddress}
          tabIndex={-1}
        />
      </div>

      <div className="form-control w-full">
        <label className="label pb-2">
          <span className="label-text font-medium text-base">
            Adresse d'affichage <span className="text-base-content/60 font-normal">(éditable)</span>
          </span>
        </label>
        <textarea
          className="textarea textarea-bordered w-full resize-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          rows={3}
          value={displayAddress}
          onChange={(e) => setDisplayAddress(e.target.value)}
          placeholder="Modifiez l'adresse si nécessaire"
        />
        {isCustom && (
          <label className="label pt-2">
            <span className="label-text-alt text-info flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              Cette adresse a été personnalisée
            </span>
          </label>
        )}
      </div>

      <div className="bg-base-200/50 rounded-lg p-4 space-y-2 border border-base-300">
        <div className="flex items-start gap-3 text-sm">
          <div className="flex-shrink-0 w-24 font-medium text-base-content/70">Coordonnées:</div>
          <div className="text-base-content/90 font-mono text-xs">
            {address.latitude.toFixed(6)}, {address.longitude.toFixed(6)}
          </div>
        </div>
        <div className="flex items-start gap-3 text-sm">
          <div className="flex-shrink-0 w-24 font-medium text-base-content/70">Précision:</div>
          <div className="text-base-content/90">
            ±{Math.round(address.accuracy)} mètres
            {address.type === 'google_place' && (
              <span className="ml-2 badge badge-sm badge-outline">Google Places</span>
            )}
            {address.type === 'gps' && (
              <span className="ml-2 badge badge-sm badge-outline">GPS appareil</span>
            )}
          </div>
        </div>
      </div>

    </div>
  );
};



