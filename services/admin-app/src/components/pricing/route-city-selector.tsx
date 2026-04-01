'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronDown, Loader2, Route } from 'lucide-react';
import { buildRouteKeySegment, buildSymmetricRouteKey } from '@lebonplan/shared-pricing';
import { GOOGLE_MAPS_API_KEY } from '@/config/services';

type RouteCitySelectorProps = {
  routeKey: string;
  onRouteKeyChange: (nextRouteKey: string) => void;
  disabled?: boolean;
  className?: string;
  regionCodes?: string[];
};

type PlaceSuggestion = {
  placeId: string;
  description: string;
};

type SelectedCity = {
  placeId: string;
  city: string;
  countryCode: string;
  description: string;
};

type FieldKey = 'departure' | 'arrival';

const MIN_QUERY_LENGTH = 2;
const DEFAULT_REGION_CODES = ['cm'];

const parseRouteKey = (routeKey: string): [SelectedCity, SelectedCity] | null => {
  const segments = routeKey
    .split('|')
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (segments.length < 2) {
    return null;
  }

  const parsed = segments
    .map((segment) => {
      const [countryCode = '', city = ''] = segment.split(':', 2);
      if (!countryCode || !city) {
        return null;
      }

      return {
        placeId: segment,
        city,
        countryCode,
        description: city,
      } satisfies SelectedCity;
    })
    .filter((value): value is SelectedCity => value !== null);

  if (parsed.length < 2) {
    return null;
  }

  return [parsed[0], parsed[1]];
};

const readComponentText = (component: any, longKey: string, shortKey: string): string => {
  const longValue = component?.[longKey];
  const shortValue = component?.[shortKey];

  if (typeof longValue === 'string' && longValue.trim()) {
    return longValue.trim();
  }

  if (typeof shortValue === 'string' && shortValue.trim()) {
    return shortValue.trim();
  }

  return '';
};

const getCityAndCountry = (place: any): { city: string; countryCode: string } | null => {
  const addressComponents = Array.isArray(place?.addressComponents) ? place.addressComponents : [];
  const localityComp = addressComponents.find((component: any) => component?.types?.includes('locality'));
  const countryComp = addressComponents.find((component: any) => component?.types?.includes('country'));

  const city = readComponentText(localityComp, 'longText', 'long_name');
  const countryCode = readComponentText(countryComp, 'shortText', 'short_name').toLowerCase();

  if (!city || !countryCode) {
    return null;
  }

  return { city, countryCode };
};

const formatSegment = (selection: SelectedCity | null): string | null => {
  if (!selection) {
    return null;
  }

  try {
    return buildRouteKeySegment(selection.countryCode, selection.city);
  } catch {
    return null;
  }
};

const buildNextRouteKey = (
  departure: SelectedCity | null,
  arrival: SelectedCity | null,
): string => {
  if (!departure || !arrival) {
    return '';
  }

  return buildSymmetricRouteKey(
    {
      countryCode: departure.countryCode,
      cityNameInEnglish: departure.city,
    },
    {
      countryCode: arrival.countryCode,
      cityNameInEnglish: arrival.city,
    },
  );
};

const useGoogleCitySuggestions = (query: string, disabled: boolean, regionCodes: string[]) => {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }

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
        const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
          },
          body: JSON.stringify({
            input: query,
            languageCode: 'fr',
            includedPrimaryTypes: ['(cities)'],
            includedRegionCodes: regionCodes,
          }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          throw new Error(`Autocomplete failed with status ${response.status}`);
        }

        const data = await response.json();
        const nextSuggestions = Array.isArray(data?.suggestions)
          ? data.suggestions
              .filter((entry: any) => entry?.placePrediction?.placeId)
              .map((entry: any) => ({
                placeId: entry.placePrediction.placeId,
                description: entry.placePrediction.text?.text || entry.placePrediction.text || '',
              }))
          : [];

        setSuggestions(nextSuggestions);
      } catch (error: any) {
        if (error?.name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [disabled, query, regionCodes]);

  return { suggestions, isLoading }; 
};

export const RouteCitySelector: React.FC<RouteCitySelectorProps> = ({
  routeKey,
  onRouteKeyChange,
  disabled = false,
  className = '',
  regionCodes = DEFAULT_REGION_CODES,
}) => {
  const [departureQuery, setDepartureQuery] = useState('');
  const [arrivalQuery, setArrivalQuery] = useState('');
  const [departureSelection, setDepartureSelection] = useState<SelectedCity | null>(null);
  const [arrivalSelection, setArrivalSelection] = useState<SelectedCity | null>(null);
  const [activeField, setActiveField] = useState<FieldKey | null>(null);
  const [departureError, setDepartureError] = useState<string | null>(null);
  const [arrivalError, setArrivalError] = useState<string | null>(null);
  const previousRouteKeyRef = useRef(routeKey);

  const normalizedRegionCodes = useMemo(
    () => regionCodes.map((code) => code.trim().toLowerCase()).filter(Boolean),
    [regionCodes],
  );

  const { suggestions: departureSuggestions, isLoading: departureLoading } = useGoogleCitySuggestions(
    departureQuery,
    disabled,
    normalizedRegionCodes,
  );
  const { suggestions: arrivalSuggestions, isLoading: arrivalLoading } = useGoogleCitySuggestions(
    arrivalQuery,
    disabled,
    normalizedRegionCodes,
  );

  const departureSegment = formatSegment(departureSelection);
  const arrivalSegment = formatSegment(arrivalSelection);
  const normalizedRouteKey = buildNextRouteKey(departureSelection, arrivalSelection);

  useEffect(() => {
    const previousRouteKey = previousRouteKeyRef.current;
    previousRouteKeyRef.current = routeKey;

    if (!routeKey.trim()) {
      if (previousRouteKey.trim() && activeField === null) {
        setDepartureSelection(null);
        setArrivalSelection(null);
        setDepartureQuery('');
        setArrivalQuery('');
      }

      return;
    }

    if (routeKey === normalizedRouteKey) {
      return;
    }

    const parsed = parseRouteKey(routeKey);
    if (!parsed) {
      return;
    }

    const [left, right] = parsed;
    setDepartureSelection((current) => {
      const currentSegment = formatSegment(current);
      const nextSegment = formatSegment(left);
      return currentSegment === nextSegment ? current : left;
    });
    setArrivalSelection((current) => {
      const currentSegment = formatSegment(current);
      const nextSegment = formatSegment(right);
      return currentSegment === nextSegment ? current : right;
    });
    setDepartureQuery((current) => (current.trim() ? current : left.city));
    setArrivalQuery((current) => (current.trim() ? current : right.city));
  }, [activeField, normalizedRouteKey, routeKey]);

  const selectCity = async (field: FieldKey, suggestion: PlaceSuggestion) => {
    if (field === 'departure') {
      setDepartureError(null);
    } else {
      setArrivalError(null);
    }

    try {
      const response = await fetch(`https://places.googleapis.com/v1/places/${suggestion.placeId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
          'X-Goog-FieldMask': 'id,formattedAddress,addressComponents',
        },
      });

      if (!response.ok) {
        throw new Error(`Place details failed with status ${response.status}`);
      }

      const place = await response.json();
      const details = getCityAndCountry(place);

      if (!details) {
        throw new Error('Impossible de normaliser cette ville.');
      }

      const nextSelection: SelectedCity = {
        placeId: suggestion.placeId,
        city: details.city,
        countryCode: details.countryCode,
        description: suggestion.description,
      };

      if (field === 'departure') {
        setDepartureSelection(nextSelection);
        setDepartureQuery(details.city);
        const nextRouteKey = buildNextRouteKey(nextSelection, arrivalSelection);
        if (routeKey !== nextRouteKey) {
          onRouteKeyChange(nextRouteKey);
        }
      } else {
        setArrivalSelection(nextSelection);
        setArrivalQuery(details.city);
        const nextRouteKey = buildNextRouteKey(departureSelection, nextSelection);
        if (routeKey !== nextRouteKey) {
          onRouteKeyChange(nextRouteKey);
        }
      }

      setActiveField(null);
    } catch {
      if (field === 'departure') {
        setDepartureError('Seules des villes valides peuvent être utilisées.');
      } else {
        setArrivalError('Seules des villes valides peuvent être utilisées.');
      }
    }
  };

  const handleQueryChange = (field: FieldKey, value: string) => {
    if (field === 'departure') {
      setDepartureError(null);
      setDepartureQuery(value);
      setDepartureSelection(null);
    } else {
      setArrivalError(null);
      setArrivalQuery(value);
      setArrivalSelection(null);
    }

    setActiveField(field);

    if (routeKey) {
      onRouteKeyChange('');
    }
  };
  const renderSuggestions = (field: FieldKey) => {
    const suggestions = field === 'departure' ? departureSuggestions : arrivalSuggestions;
    const isLoading = field === 'departure' ? departureLoading : arrivalLoading;
    const query = field === 'departure' ? departureQuery : arrivalQuery;

    if (activeField !== field || disabled) {
      return null;
    }

    if (query.trim().length < MIN_QUERY_LENGTH) {
      return null;
    }

    return (
      <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xl">
        {isLoading ? (
          <div className="flex items-center gap-2 px-4 py-3 text-sm text-base-content/70">
            <Loader2 size={16} className="animate-spin" />
            Recherche des villes...
          </div>
        ) : suggestions.length > 0 ? (
          <ul className="max-h-72 overflow-y-auto py-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion.placeId}>
                <button
                  type="button"
                  className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-base-200"
                  onMouseDown={(event) => {
                    event.preventDefault();
                    void selectCity(field, suggestion);
                  }}
                >
                  <Route size={16} className="mt-0.5 shrink-0 text-base-content/45" />
                  <span className="text-sm text-base-content">{suggestion.description}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-4 py-3 text-sm text-base-content/60">Aucune ville trouvée.</div>
        )}
      </div>
    );
  };

  return (
    <div className={`space-y-4 ${className}`.trim()}>
      <div className="space-y-2">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] lg:gap-5">
          <span className="label-text font-semibold">Ville A</span>
          <span />
          <span className="label-text font-semibold">Ville B</span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] lg:gap-5 lg:items-center">
          <label className="form-control relative">
            <div className="relative">
              <input
                className="input input-bordered w-full pr-10"
                value={departureQuery}
                disabled={disabled}
                onFocus={() => setActiveField('departure')}
                onChange={(event) => handleQueryChange('departure', event.target.value)}
                placeholder="Rechercher une ville..."
                aria-label="Ville A"
              />
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40"
              />
            </div>
            {renderSuggestions('departure')}
          </label>

          <div className="hidden lg:flex items-center justify-center">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full border border-base-300 bg-base-200/40 text-base-content/60"
              aria-hidden="true"
              title="Route bidirectionnelle"
            >
              <ArrowLeftRight size={16} />
            </div>
          </div>

          <label className="form-control relative">
            <div className="relative">
              <input
                className="input input-bordered w-full pr-10"
                value={arrivalQuery}
                disabled={disabled}
                onFocus={() => setActiveField('arrival')}
                onChange={(event) => handleQueryChange('arrival', event.target.value)}
                placeholder="Rechercher une ville..."
                aria-label="Ville B"
              />
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40"
              />
            </div>
            {renderSuggestions('arrival')}
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] lg:gap-5">
          <div
            className={
              departureError
                ? 'flex items-center justify-between gap-3 text-xs text-error'
                : 'flex items-center justify-between gap-3 text-xs text-base-content/60'
            }
          >
            <span>{departureError ?? 'Villes uniquement'}</span>
            <span className="font-mono">{departureSegment ?? '—'}</span>
          </div>
          <span />
          <div
            className={
              arrivalError
                ? 'flex items-center justify-between gap-3 text-xs text-error'
                : 'flex items-center justify-between gap-3 text-xs text-base-content/60'
            }
          >
            <span>{arrivalError ?? 'Villes uniquement'}</span>
            <span className="font-mono">{arrivalSegment ?? '—'}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-200/30 px-4 py-3">
        <div className="flex flex-col gap-2 text-sm">
          <span className="font-medium text-base-content">Clé d’itinéraire symétrique</span>
          <span className="font-mono text-xs text-base-content/70">
            {normalizedRouteKey || 'Sélectionne les deux villes de la route pour générer la clé symétrique.'}
          </span>
        </div>
      </div>
    </div>
  );
};
