'use client';

import React, { useState, useEffect } from 'react';
import { AddressSelectionData } from '../types/address-selection.types';

export interface AddressConfirmationScreenProps {
  address: AddressSelectionData;
  onConfirm: (displayAddress: string) => void;
  onBack: () => void;
}

/**
 * Screen for confirming and editing the display address
 * Shows formatted address and allows editing the displayAddress
 */
export const AddressConfirmationScreen: React.FC<AddressConfirmationScreenProps> = ({
  address,
  onConfirm,
  onBack,
}) => {
  const [displayAddress, setDisplayAddress] = useState(address.displayAddress || address.formattedAddress);

  useEffect(() => {
    setDisplayAddress(address.displayAddress || address.formattedAddress);
  }, [address]);

  const handleConfirm = () => {
    onConfirm(displayAddress);
  };

  const isCustom = displayAddress !== address.formattedAddress;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-2">Confirmer l'adresse</h3>
        <p className="text-sm text-base-content/70 mb-4">
          Vérifiez et modifiez si nécessaire l'adresse d'affichage
        </p>
      </div>

      <div className="form-control w-full">
        <label className="label">
          <span className="label-text">Adresse formatée (Google)</span>
        </label>
        <div className="input input-bordered w-full bg-base-200" contentEditable={false}>
          {address.formattedAddress}
        </div>
      </div>

      <div className="form-control w-full">
        <label className="label">
          <span className="label-text">Adresse d'affichage (éditable)</span>
        </label>
        <textarea
          className="textarea textarea-bordered w-full"
          rows={3}
          value={displayAddress}
          onChange={(e) => setDisplayAddress(e.target.value)}
          placeholder="Modifiez l'adresse si nécessaire"
        />
        {isCustom && (
          <label className="label">
            <span className="label-text-alt text-info">
              Cette adresse a été personnalisée
            </span>
          </label>
        )}
      </div>

      <div className="text-sm text-base-content/60 space-y-1">
        <p>
          <strong>Coordonnées:</strong> {address.latitude.toFixed(6)}, {address.longitude.toFixed(6)}
        </p>
        <p>
          <strong>Précision:</strong> ±{Math.round(address.accuracy)} mètres
          {address.type === 'google_place' && ' (Google Places)'}
          {address.type === 'gps' && ' (GPS appareil)'}
        </p>
      </div>

      <div className="flex gap-2 justify-end mt-6">
        <button className="btn btn-outline" onClick={onBack}>
          Retour
        </button>
        <button className="btn btn-primary" onClick={handleConfirm}>
          Confirmer
        </button>
      </div>
    </div>
  );
};



