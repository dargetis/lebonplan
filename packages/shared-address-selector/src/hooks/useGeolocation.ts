import { useState, useCallback } from 'react';

export interface UseGeolocationReturn {
  position: GeolocationPosition | null;
  accuracy: number | null;
  error: GeolocationPositionError | null;
  isLoading: boolean;
  getPosition: () => Promise<void>;
}

/**
 * Hook for device geolocation
 * Uses navigator.geolocation API to get current position
 */
export function useGeolocation(): UseGeolocationReturn {
  const [position, setPosition] = useState<GeolocationPosition | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [error, setError] = useState<GeolocationPositionError | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const getPosition = useCallback(async () => {
    if (!navigator.geolocation) {
      const geoError = {
        code: 0,
        message: 'Geolocation is not supported by this browser',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError;
      setError(geoError);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setPosition(null);
    setAccuracy(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition(pos);
        setAccuracy(pos.coords.accuracy);
        setIsLoading(false);
      },
      (err) => {
        setError(err);
        setIsLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  return {
    position,
    accuracy,
    error,
    isLoading,
    getPosition,
  };
}



