import { useState, useEffect, useRef, useCallback } from 'react';
import { AddressSelectionData } from '../types/address-selection.types';

/**
 * Fallback: extrait une ville depuis une adresse formatée "..., Ville, Pays" ou "Ville, Pays".
 * Ex: "TotalEnergies Béssengue, Douala, Cameroun" → "Douala"
 */
function extractCityFromFormattedAddress(formattedAddress: string): string {
  if (!formattedAddress?.trim()) return '';
  const parts = formattedAddress.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) return parts[parts.length - 2]; // avant-dernier = ville (avant pays)
  if (parts.length === 1) return parts[0];
  return '';
}

export interface PlaceSuggestion {
  placeId: string;
  description: string;
}

export interface UseGooglePlacesReturn {
  inputValue: string;
  suggestions: PlaceSuggestion[];
  isLoading: boolean;
  setInputValue: (value: string) => void;
  selectPlace: (placeId: string) => Promise<AddressSelectionData | null>;
}

/**
 * Hook for Google Places Autocomplete using Places API (New) - REST
 * Documentation: https://developers.google.com/maps/documentation/places/web-service/place-autocomplete
 * 
 * Response structure for autocomplete:
 * {
 *   "suggestions": [
 *     {
 *       "placePrediction": {
 *         "placeId": "string",
 *         "text": {
 *           "text": "string",
 *           "matches": [...]
 *         }
 *       }
 *     }
 *   ]
 * }
 * 
 * Response structure for place details:
 * {
 *   "id": "string (place_id)",
 *   "formattedAddress": "string",
 *   "addressComponents": [...]
 * }
 */
type RequestHeadersResolver = (() => Record<string, string>) | undefined;

const resolveHeaders = (getRequestHeaders: RequestHeadersResolver): Record<string, string> => {
  return getRequestHeaders ? getRequestHeaders() : {};
};

export function useGooglePlaces(
  googleBaseUrl: string,
  getRequestHeaders?: () => Record<string, string>,
): UseGooglePlacesReturn {
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Debounced autocomplete search using Places API (New)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    if (!inputValue.trim() || inputValue.length < 2) {
      setSuggestions([]);
      return;
    }

    setIsLoading(true);

    debounceTimerRef.current = setTimeout(async () => {
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch(
          `${googleBaseUrl.replace(/\/+$/, '')}/places/v1/places:autocomplete`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...resolveHeaders(getRequestHeaders),
            },
            body: JSON.stringify({
              input: inputValue,
              languageCode: 'fr',
            }),
            signal: abortController.signal,
          }
        );

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Places API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();

        // Places API (New) response structure:
        // { suggestions: [{ placePrediction: { placeId, text: { text } } }] }
        if (data.suggestions && Array.isArray(data.suggestions)) {
          const placeSuggestions: PlaceSuggestion[] = data.suggestions
            .filter((s: any) => s.placePrediction && s.placePrediction.placeId)
            .map((s: any) => ({
              placeId: s.placePrediction.placeId,
              description: s.placePrediction.text?.text || s.placePrediction.text || '',
            }));
          setSuggestions(placeSuggestions);
        } else {
          setSuggestions([]);
        }
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('Error fetching autocomplete suggestions:', error);
          setSuggestions([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [getRequestHeaders, googleBaseUrl, inputValue]);

  const selectPlace = useCallback(
    async (placeId: string): Promise<AddressSelectionData | null> => {
      try {
        // Places API (New) - Get place details
        // Documentation: https://developers.google.com/maps/documentation/places/web-service/place-details
        const response = await fetch(
          `${googleBaseUrl.replace(/\/+$/, '')}/places/v1/places/${placeId}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...resolveHeaders(getRequestHeaders),
            },
          }
        );

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Places API error: ${response.status} - ${errorText}`);
        }

        const place = await response.json();

        // Extraire city: addressComponents (Places New = longText/shortText en string, Geocoding = long_name) puis fallback formattedAddress
        const addressComponents = place.addressComponents || [];
        const localityComp = addressComponents.find((c: any) => c.types?.includes('locality'));
        const admin1Comp = addressComponents.find((c: any) => c.types?.includes('administrative_area_level_1'));
        const admin2Comp = addressComponents.find((c: any) => c.types?.includes('administrative_area_level_2'));
        const comp = localityComp || admin1Comp || admin2Comp;
        const cityFromComp = comp && (
          (typeof comp.longText === 'string' ? comp.longText : comp.longText?.text) ||
          comp.long_name
        );
        const formattedAddress = place.formattedAddress || '';
        const city = (cityFromComp && String(cityFromComp).trim()) || extractCityFromFormattedAddress(formattedAddress);

        // Places API (New) response structure:
        // { id: "place_id", formattedAddress: "string", addressComponents: [...], location: { latitude, longitude } }
        const addressData: AddressSelectionData = {
          type: 'google_place',
          googlePlaceId: place.id || placeId,
          latitude: place.location?.latitude || 0,
          longitude: place.location?.longitude || 0,
          accuracy: 50, // Précision par défaut pour Google Places
          formattedAddress: place.formattedAddress || '',
          displayAddress: place.formattedAddress || '',
          isCustomDisplayAddress: false,
          city: city,
        };

        return addressData;
      } catch (error) {
        console.error('Error fetching place details:', error);
        throw error;
      }
    },
    [getRequestHeaders, googleBaseUrl]
  );

  return {
    inputValue,
    suggestions,
    isLoading,
    setInputValue,
    selectPlace,
  };
}
