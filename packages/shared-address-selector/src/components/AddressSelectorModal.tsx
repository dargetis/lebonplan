'use client';

import React, { useState, useEffect } from 'react';
import { X, MapPin, Search } from 'lucide-react';
import { AddressSelectionData } from '../types/address-selection.types';
import { useGeolocation } from '../hooks/useGeolocation';
import { useGooglePlaces } from '../hooks/useGooglePlaces';
import { AddressConfirmationScreen } from './AddressConfirmationScreen';

export interface AddressSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (data: AddressSelectionData) => void;
  apiKey: string;
  /** Maximum accuracy in meters for GPS (default: 50m) */
  maxAccuracy?: number;
}

type ModalStep = 'gps_loading' | 'gps_error' | 'search' | 'confirmation';

/**
 * Main modal component that orchestrates the address selection flow
 * Uses Places API (New) for autocomplete and Geocoding API v3 for reverse geocoding
 */
export const AddressSelectorModal: React.FC<AddressSelectorModalProps> = ({
  isOpen,
  onClose,
  onComplete,
  apiKey,
  maxAccuracy = 50,
}) => {
  const [step, setStep] = useState<ModalStep>('gps_loading');
  const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
  const [gpsErrorReason, setGpsErrorReason] = useState<string>('');

  const { position, accuracy, error: geoError, isLoading: geoLoading, getPosition } = useGeolocation();
  const {
    inputValue,
    suggestions,
    isLoading: placesLoading,
    setInputValue,
    selectPlace,
  } = useGooglePlaces(apiKey);

  // Auto-start GPS when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('gps_loading');
      setSelectedAddress(null);
      setInputValue('');
      setGpsErrorReason('');
      getPosition();
    }
  }, [isOpen, getPosition, setInputValue]);

  // Handle GPS geolocation flow - check accuracy and process
  useEffect(() => {
    if (step === 'gps_loading' && position && !selectedAddress) {
      handleGPSPosition(position, accuracy);
    }
  }, [step, position, accuracy, selectedAddress, maxAccuracy]);

  // Handle GPS errors
  useEffect(() => {
    if (step === 'gps_loading' && geoError) {
      let reason = '';
      if (geoError.code === geoError.PERMISSION_DENIED) {
        reason = 'Permission refusée. Veuillez autoriser l\'accès à votre position.';
      } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
        reason = 'Position indisponible. Votre appareil ne peut pas déterminer votre position.';
      } else if (geoError.code === geoError.TIMEOUT) {
        reason = 'Délai d\'attente dépassé. La géolocalisation a pris trop de temps.';
      } else {
        reason = geoError.message || 'Erreur de géolocalisation.';
      }
      setGpsErrorReason(reason);
      setStep('gps_error');
    }
  }, [step, geoError]);

  const handleGPSPosition = async (pos: GeolocationPosition, acc: number | null) => {
    // Check accuracy first
    if (acc !== null && acc > maxAccuracy) {
      setGpsErrorReason(
        `Précision insuffisante (${Math.round(acc)}m). La précision doit être inférieure à ${maxAccuracy}m pour être utilisable.`
      );
      setStep('gps_error');
      return;
    }

    try {
      // Geocoding API v3 - Reverse geocoding
      // Documentation: https://developers.google.com/maps/documentation/geocoding/requests-reverse-geocoding
      // Response structure:
      // {
      //   "results": [
      //     {
      //       "place_id": "string",
      //       "formatted_address": "string",
      //       "address_components": [...],
      //       "geometry": {...}
      //     }
      //   ],
      //   "status": "OK"
      // }
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${pos.coords.latitude},${pos.coords.longitude}&key=${apiKey}&language=fr`
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Geocoding API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();

      // Check API status
      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        throw new Error(`Geocoding API status: ${data.status}`);
      }

      if (data.results && data.results.length > 0) {
        const result = data.results[0];
        const addressData: AddressSelectionData = {
          type: 'gps',
          googlePlaceId: result.place_id || '',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: acc || 0, // Précision GPS réelle
          formattedAddress: result.formatted_address || '',
          displayAddress: result.formatted_address || '',
          isCustomDisplayAddress: false,
        };
        setSelectedAddress(addressData);
        setStep('confirmation');
      } else {
        setGpsErrorReason('Impossible de convertir les coordonnées GPS en adresse. Veuillez réessayer ou rechercher manuellement.');
        setStep('gps_error');
      }
    } catch (error) {
      console.error('Error during reverse geocoding:', error);
      setGpsErrorReason('Erreur lors de la conversion de la position en adresse. Veuillez réessayer ou rechercher manuellement.');
      setStep('gps_error');
    }
  };

  const handleRetryGPS = () => {
    setStep('gps_loading');
    setGpsErrorReason('');
    getPosition();
  };

  const handleSearchManually = () => {
    setStep('search');
  };

  const handlePlaceSelect = async (placeId: string) => {
    try {
      const address = await selectPlace(placeId);
      if (address) {
        setSelectedAddress(address);
        setStep('confirmation');
      }
    } catch (error) {
      console.error('Error selecting place:', error);
    }
  };

  const handleConfirm = (displayAddress: string) => {
    if (selectedAddress) {
      const finalAddress: AddressSelectionData = {
        ...selectedAddress,
        displayAddress,
        isCustomDisplayAddress: displayAddress !== selectedAddress.formattedAddress,
      };
      onComplete(finalAddress);
    }
  };

  const handleBack = () => {
    if (step === 'confirmation') {
      setStep('gps_error');
      setSelectedAddress(null);
    } else if (step === 'search') {
      setStep('gps_error');
    }
  };

  if (!isOpen) return null;

  const sizeClasses: Record<string, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
  };

  return (
    <div className="modal modal-open">
      <div className={`modal-box ${sizeClasses['lg']}`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">
            {step === 'gps_loading' && 'Localisation en cours...'}
            {step === 'gps_error' && 'Géolocalisation indisponible'}
            {step === 'search' && 'Rechercher une adresse'}
            {step === 'confirmation' && 'Confirmer l\'adresse'}
          </h3>
          <button className="btn btn-sm btn-circle btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="my-4">
          {step === 'gps_loading' && (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-8">
                <span className="loading loading-spinner loading-lg"></span>
                <span className="ml-3">Récupération de votre position GPS...</span>
              </div>
              <p className="text-sm text-center text-base-content/70">
                Nous essayons d'obtenir votre position avec une précision maximale de {maxAccuracy}m
              </p>
            </div>
          )}

          {step === 'gps_error' && (
            <div className="space-y-4">
              <div className="alert alert-warning">
                <div>
                  <h3 className="font-bold">Géolocalisation GPS indisponible</h3>
                  <div className="text-sm mt-2">
                    {gpsErrorReason || 'La géolocalisation GPS n\'a pas pu être utilisée.'}
                  </div>
                </div>
              </div>

              <p className="text-sm text-base-content/70">
                Vous pouvez réessayer la géolocalisation GPS ou rechercher votre adresse manuellement.
              </p>

              <div className="space-y-2">
                <button
                  className="btn btn-primary w-full justify-start"
                  onClick={handleRetryGPS}
                >
                  <MapPin size={20} />
                  Réessayer la géolocalisation GPS
                </button>
                <button
                  className="btn btn-outline w-full justify-start"
                  onClick={handleSearchManually}
                >
                  <Search size={20} />
                  Rechercher manuellement
                </button>
              </div>
            </div>
          )}

          {step === 'search' && (
            <div className="space-y-4">
              <div className="form-control w-full">
                <label className="label">
                  <span className="label-text">Rechercher une adresse</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Tapez une adresse..."
                  autoFocus
                />
                {placesLoading && (
                  <label className="label">
                    <span className="label-text-alt">Recherche en cours...</span>
                  </label>
                )}
              </div>

              {suggestions.length > 0 && (
                <div className="border border-base-300 rounded-lg max-h-60 overflow-y-auto">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion.placeId}
                      className="w-full text-left px-4 py-3 hover:bg-base-200 border-b border-base-300 last:border-b-0"
                      onClick={() => handlePlaceSelect(suggestion.placeId)}
                    >
                      <div className="font-medium">{suggestion.description}</div>
                    </button>
                  ))}
                </div>
              )}

              {suggestions.length === 0 && inputValue.length >= 2 && !placesLoading && (
                <div className="text-sm text-base-content/60 text-center py-4">
                  Aucune suggestion trouvée. Continuez à taper pour rechercher.
                </div>
              )}

              <div className="flex gap-2 justify-end mt-4">
                <button className="btn btn-outline" onClick={handleBack}>
                  Retour
                </button>
              </div>
            </div>
          )}

          {step === 'confirmation' && selectedAddress && (
            <AddressConfirmationScreen
              address={selectedAddress}
              onConfirm={handleConfirm}
              onBack={handleBack}
            />
          )}
        </div>
      </div>

      {/* Backdrop */}
      <div className="modal-backdrop bg-base-200/80" onClick={onClose}></div>
    </div>
  );
};
