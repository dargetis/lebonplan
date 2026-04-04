'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, MapPin, Search } from 'lucide-react';
import { AddressSelectionData } from '../types/address-selection.types';
import { useGeolocation } from '../hooks/useGeolocation';
import { useGooglePlaces } from '../hooks/useGooglePlaces';
import { AddressConfirmationScreen } from './AddressConfirmationScreen';

/** Fallback: extrait la ville depuis une adresse formatée "..., Ville, Pays". */
function extractCityFromFormattedAddress(formattedAddress: string): string {
  if (!formattedAddress?.trim()) return '';
  const parts = formattedAddress.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) return parts[parts.length - 2];
  if (parts.length === 1) return parts[0];
  return '';
}

export interface AddressSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (data: AddressSelectionData) => void;
  googleBaseUrl: string;
  getRequestHeaders?: () => Record<string, string>;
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
  googleBaseUrl,
  getRequestHeaders,
  maxAccuracy = 50,
}) => {
  const [step, setStep] = useState<ModalStep>('gps_loading');
  const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
  const [gpsErrorReason, setGpsErrorReason] = useState<string>('');
  const [displayAddress, setDisplayAddress] = useState<string>('');

  const { position, accuracy, error: geoError, isLoading: geoLoading, getPosition } = useGeolocation();
  const {
    inputValue,
    suggestions,
    isLoading: placesLoading,
    setInputValue,
    selectPlace,
  } = useGooglePlaces(googleBaseUrl, getRequestHeaders);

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
      const geocodeUrl = new URL(
        `${googleBaseUrl.replace(/\/+$/, '')}/maps/maps/api/geocode/json`,
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
      );
      geocodeUrl.searchParams.set('latlng', `${pos.coords.latitude},${pos.coords.longitude}`);
      geocodeUrl.searchParams.set('language', 'fr');

      const response = await fetch(geocodeUrl.toString(), {
        headers: {
          ...getRequestHeaders?.(),
        },
      });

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
        const formattedAddress = result.formatted_address || '';

        // Extraire city: address_components (Geocoding API = long_name) puis fallback formatted_address
        const addressComponents = result.address_components || [];
        const localityComp = addressComponents.find((c: any) => c.types?.includes('locality'));
        const admin1Comp = addressComponents.find((c: any) => c.types?.includes('administrative_area_level_1'));
        const admin2Comp = addressComponents.find((c: any) => c.types?.includes('administrative_area_level_2'));
        const cityComp = localityComp || admin1Comp || admin2Comp;
        const cityFromComp = cityComp?.long_name;
        const city = (cityFromComp && String(cityFromComp).trim()) || extractCityFromFormattedAddress(formattedAddress);

        const addressData: AddressSelectionData = {
          type: 'gps',
          googlePlaceId: result.place_id || '',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: acc || 0, // Précision GPS réelle
          formattedAddress: result.formatted_address || '',
          displayAddress: result.formatted_address || '',
          isCustomDisplayAddress: false,
          city: city,
        };
        setSelectedAddress(addressData);
        setDisplayAddress(result.formatted_address || '');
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
        setDisplayAddress(address.displayAddress || address.formattedAddress);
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

  const sizeClasses: Record<string, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
  };

  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Utiliser useEffect pour ouvrir/fermer la dialog avec l'API native
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Maintenir le focus sur l'input de recherche quand les suggestions changent
  useEffect(() => {
    if (step === 'search' && searchInputRef.current && document.activeElement !== searchInputRef.current) {
      // Ne pas restaurer le focus si l'utilisateur a volontairement cliqué ailleurs
      // Seulement si le focus est perdu à cause d'un re-render
      const activeElement = document.activeElement;
      if (!activeElement || activeElement === document.body) {
        searchInputRef.current.focus();
      }
    }
  }, [suggestions, step]);

  const modalContent = (
    <dialog ref={dialogRef} className="modal" onClose={onClose}>
      <div
        className={`modal-box ${sizeClasses['lg']} max-w-4xl w-full flex flex-col h-[85vh]`}
      >
        {/* Header - Fixed */}
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-base-300 flex-shrink-0">
          <h3 className="text-xl font-semibold text-base-content">
            {step === 'gps_loading' && 'Localisation en cours...'}
            {step === 'gps_error' && 'Géolocalisation indisponible'}
            {step === 'search' && 'Rechercher une adresse'}
            {step === 'confirmation' && 'Confirmer l\'adresse'}
          </h3>
          <button
            type="button"
            className="btn btn-sm btn-circle btn-ghost hover:bg-base-200 transition-colors"
            onClick={onClose}
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body - NO scroll here */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {step === 'gps_loading' && (
            <div className="flex flex-col items-center justify-center py-12 space-y-6">
              <div className="flex items-center space-x-4">
                <span className="loading loading-spinner loading-lg text-primary"></span>
                <span className="text-base font-medium text-base-content">
                  Récupération de votre position GPS...
                </span>
              </div>
              <p className="text-sm text-center text-base-content/60 max-w-md">
                Nous essayons d'obtenir votre position avec une précision maximale de{' '}
                <span className="font-semibold text-primary">{maxAccuracy}m</span>
              </p>
            </div>
          )}

          {step === 'gps_error' && (
            <div className="space-y-6">
              <div className="alert alert-warning shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div className="flex-1">
                  <h3 className="font-semibold text-base">Géolocalisation GPS indisponible</h3>
                  <div className="text-sm mt-1 leading-relaxed">
                    {gpsErrorReason || 'La géolocalisation GPS n\'a pas pu être utilisée.'}
                  </div>
                </div>
              </div>

              <p className="text-sm text-base-content/70 leading-relaxed">
                Vous pouvez réessayer la géolocalisation GPS ou rechercher votre adresse manuellement.
              </p>

              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  className="btn btn-primary w-full justify-start gap-3 h-12 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  onClick={handleRetryGPS}
                >
                  <MapPin size={20} className="flex-shrink-0" />
                  <span>Réessayer la géolocalisation GPS</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline w-full justify-start gap-3 h-12 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  onClick={handleSearchManually}
                >
                  <Search size={20} className="flex-shrink-0" />
                  <span>Rechercher manuellement</span>
                </button>
              </div>
            </div>
          )}

          {step === 'search' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="form-control w-full flex-shrink-0 mb-4">
                <label className="label pb-2">
                  <span className="label-text font-medium text-base">Rechercher une adresse</span>
                </label>
                <div className="relative">
                  <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    className="input input-bordered w-full pl-10 pr-4 h-12 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Tapez une adresse (ex: 123 rue de la Paix, Paris)"
                    autoFocus
                  />
                </div>
                {placesLoading && (
                  <label className="label pt-3">
                    <span className="label-text-alt text-primary flex items-center gap-2">
                      <span className="loading loading-spinner loading-xs"></span>
                      Recherche en cours...
                    </span>
                  </label>
                )}
                {!placesLoading && inputValue.length > 0 && inputValue.length < 2 && (
                  <label className="label pt-3">
                    <span className="label-text-alt text-base-content/50">
                      Tapez au moins 2 caractères pour rechercher
                    </span>
                  </label>
                )}
              </div>

              {suggestions.length > 0 && (
                <div className="card bg-base-100 border border-base-300 shadow-md flex-shrink-0" style={{ height: '50vh' }}>
                  <ul className="list overflow-y-auto h-full">
                    {suggestions.map((suggestion, index) => (
                      <li key={suggestion.placeId} className="list-row">
                        <button
                          type="button"
                          className="w-full px-3 py-2.5 hover:bg-primary/5 active:bg-primary/10 transition-colors cursor-pointer text-left group relative"
                          onMouseDown={(e) => {
                            // Empêcher le blur de l'input pendant le clic
                            e.preventDefault();
                          }}
                          onClick={() => handlePlaceSelect(suggestion.placeId)}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex-shrink-0">
                              <MapPin size={18} className="text-primary group-hover:scale-110 transition-transform" />
                            </div>
                            <div className="flex-1 min-w-0 pr-6">
                              <div className="text-sm text-base-content leading-snug break-words">
                                {suggestion.description}
                              </div>
                            </div>
                          </div>
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-primary" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {suggestions.length === 0 && inputValue.length >= 2 && !placesLoading && (
                <div className="alert alert-warning shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div>
                    <div className="font-medium">Aucune adresse trouvée</div>
                    <div className="text-xs">Essayez de reformuler votre recherche</div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-base-300">
                <button
                  type="button"
                  className="btn btn-outline min-w-[100px] transition-all hover:scale-[1.02] active:scale-[0.98]"
                  onClick={handleBack}
                >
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
              displayAddress={displayAddress}
              onDisplayAddressChange={setDisplayAddress}
            />
          )}
        </div>

        {/* Footer - Fixed (only for confirmation step) */}
        {step === 'confirmation' && (
          <div className="flex gap-3 justify-end pt-4 mt-4 border-t border-base-300 flex-shrink-0">
            <button
              type="button"
              className="btn btn-outline min-w-[100px] transition-all hover:scale-[1.02] active:scale-[0.98]"
              onClick={handleBack}
            >
              Retour
            </button>
            <button
              type="button"
              className="btn btn-primary min-w-[100px] transition-all hover:scale-[1.02] active:scale-[0.98]"
              onClick={() => {
                if (selectedAddress && displayAddress) {
                  handleConfirm(displayAddress);
                }
              }}
            >
              Confirmer
            </button>
          </div>
        )}
      </div>

      <div role="button" tabIndex={0} aria-label="Fermer" className="modal-backdrop" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClose(); } }} />
    </dialog>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
