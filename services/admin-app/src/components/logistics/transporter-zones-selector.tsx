'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Loader2, X } from 'lucide-react';
import { buildRouteKeySegment } from '@lebonplan/shared-pricing';
import { GOOGLE_PROXY_BASE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';

// ─── Types ────────────────────────────────────────────────────────────────────

type PlaceSuggestion = {
  placeId: string;
  description: string;
};

type SelectedCity = {
  placeId: string;
  city: string;
  countryCode: string;
  cityKey: string; // ex: "cm:douala"
  description: string;
};

// ─── Props ────────────────────────────────────────────────────────────────────

type TransporterZonesSelectorProps = {
  /** Valeur courante : liste de clés de ville (ex: ["cm:douala", "cm:yaounde"]) */
  value: string[];
  /** Callback appelé à chaque ajout/suppression de ville */
  onChange: (zones: string[]) => void;
  /** Nom du champ hidden inclus dans le formulaire (séparateur virgule) */
  name?: string;
  disabled?: boolean;
  /** Codes pays Google Places (défaut: ["cm"]) */
  regionCodes?: string[];
};

// ─── Constantes ───────────────────────────────────────────────────────────────

const MIN_QUERY_LENGTH = 2;
const DEFAULT_REGION_CODES = ['cm'];

// ─── Helpers (mêmes que RouteCitySelector) ────────────────────────────────────

const readComponentText = (component: any, longKey: string, shortKey: string): string => {
  const longValue = component?.[longKey];
  const shortValue = component?.[shortKey];
  if (typeof longValue === 'string' && longValue.trim()) return longValue.trim();
  if (typeof shortValue === 'string' && shortValue.trim()) return shortValue.trim();
  return '';
};

const getCityAndCountry = (place: any): { city: string; countryCode: string } | null => {
  const addressComponents = Array.isArray(place?.addressComponents) ? place.addressComponents : [];
  const localityComp = addressComponents.find((c: any) => c?.types?.includes('locality'));
  const countryComp = addressComponents.find((c: any) => c?.types?.includes('country'));
  const city = readComponentText(localityComp, 'longText', 'long_name');
  const countryCode = readComponentText(countryComp, 'shortText', 'short_name').toLowerCase();
  if (!city || !countryCode) return null;
  return { city, countryCode };
};

// ─── Hook : suggestions Google Places ────────────────────────────────────────

const useGoogleCitySuggestions = (query: string, disabled: boolean, regionCodes: string[]) => {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) abortRef.current.abort();

    if (disabled || !query.trim() || query.trim().length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    debounceRef.current = setTimeout(async () => {
      const abortController = new AbortController();
      abortRef.current = abortController;

      try {
        const response = await axiosInstance.post(
          `${GOOGLE_PROXY_BASE_URL}/places/v1/places:autocomplete`,
          {
            input: query,
            languageCode: 'fr',
            includedPrimaryTypes: ['(cities)'],
            includedRegionCodes: regionCodes,
          },
          { signal: abortController.signal },
        );

        const data = response.data;
        setSuggestions(
          Array.isArray(data?.suggestions)
            ? data.suggestions
                .filter((entry: any) => entry?.placePrediction?.placeId)
                .map((entry: any) => ({
                  placeId: entry.placePrediction.placeId,
                  description: entry.placePrediction.text?.text || '',
                }))
            : [],
        );
      } catch (error: any) {
        if (error?.name !== 'AbortError') setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [disabled, query, regionCodes]);

  return { suggestions, isLoading };
};

// ─── Composant principal ──────────────────────────────────────────────────────

export const TransporterZonesSelector: React.FC<TransporterZonesSelectorProps> = ({
  value,
  onChange,
  name,
  disabled = false,
  regionCodes = DEFAULT_REGION_CODES,
}) => {
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedRegionCodes = useMemo(
    () => regionCodes.map((c) => c.trim().toLowerCase()).filter(Boolean),
    [regionCodes],
  );
  const { suggestions, isLoading } = useGoogleCitySuggestions(query, disabled, normalizedRegionCodes);

  const handleSelect = async (suggestion: PlaceSuggestion) => {
    setError(null);
    setShowDropdown(false);
    setQuery('');

    try {
      const response = await axiosInstance.get(
        `${GOOGLE_PROXY_BASE_URL}/places/v1/places/${suggestion.placeId}`,
        {
          headers: { 'X-Goog-FieldMask': 'id,formattedAddress,addressComponents' },
        },
      );

      const details = getCityAndCountry(response.data);
      if (!details) throw new Error('Impossible de normaliser cette ville.');

      const cityKey = buildRouteKeySegment(details.countryCode, details.city);

      if (!value.includes(cityKey)) {
        onChange([...value, cityKey]);
      }
    } catch {
      setError('Ville invalide. Réessaie.');
    }
  };

  const handleRemove = (cityKey: string) => {
    onChange(value.filter((k) => k !== cityKey));
  };

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setError(null);
    setShowDropdown(true);
  };

  return (
    <div className="space-y-2">
      {/* Chips des villes sélectionnées */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((cityKey) => (
            <span
              key={cityKey}
              className="inline-flex items-center gap-1.5 rounded-full border border-base-300 bg-base-200 px-3 py-1 text-sm font-mono"
            >
              <MapPin size={12} className="text-base-content/50" />
              {cityKey}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(cityKey)}
                  className="ml-0.5 text-base-content/40 hover:text-error transition-colors"
                  aria-label={`Retirer ${cityKey}`}
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Input de recherche */}
      {!disabled && (
        <div className="relative">
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              className="input input-bordered w-full pr-10"
              value={query}
              onChange={handleQueryChange}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              placeholder="Ajouter une ville desservie…"
            />
            {isLoading && (
              <Loader2
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-base-content/40"
              />
            )}
          </div>

          {/* Dropdown suggestions */}
          {showDropdown && query.trim().length >= MIN_QUERY_LENGTH && (
            <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xl">
              {isLoading ? (
                <div className="flex items-center gap-2 px-4 py-3 text-sm text-base-content/70">
                  <Loader2 size={14} className="animate-spin" />
                  Recherche…
                </div>
              ) : suggestions.length > 0 ? (
                <ul className="max-h-60 overflow-y-auto py-1">
                  {suggestions.map((s) => (
                    <li key={s.placeId}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-base-200"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          void handleSelect(s);
                        }}
                      >
                        <MapPin size={14} className="shrink-0 text-base-content/40" />
                        {s.description}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-3 text-sm text-base-content/60">Aucune ville trouvée.</div>
              )}
            </div>
          )}
        </div>
      )}

      {error && <p className="text-xs text-error">{error}</p>}

      {/* Input caché pour compatibilité formulaire HTML (valeur séparée par virgules) */}
      {name && (
        <input type="hidden" name={name} value={value.join(',')} />
      )}
    </div>
  );
};
