import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import axios from 'axios';

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  city: string;
  formattedAddress: string;
}

export interface ReverseGeocodeResult {
  city: string;
  formattedAddress: string;
}

/**
 * Service de géocodage avec fallback automatique
 *
 * Stratégie:
 * 1. Essayer Google Maps Geocoding API (primary)
 * 2. Si échec ou pas de clé → fallback OpenStreetMap Nominatim API (gratuit)
 *
 * Priorité config: DB → ENV → Default (via ConfigHierarchyService)
 */
@Injectable()
export class GeocodingService {
  private readonly googleMapsApiUrl = 'https://maps.googleapis.com/maps/api/geocode/json';
  private readonly nominatimApiUrl = 'https://nominatim.openstreetmap.org';
  private readonly cache = new Map<string, { data: any; exp: number }>();

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Géocoder une adresse → coords + city
   * Essaie Google Maps en premier, fallback sur OpenStreetMap si échec
   */
  async geocodeAddress(address: string, city?: string): Promise<GeocodeResult> {
    const query = city ? `${address}, ${city}` : address;
    const cacheKey = `geocode:${query}`;

    // Check cache
    const cached = this.getFromCache<GeocodeResult>(cacheKey);
    if (cached) {
      this.logger.debug(`Geocoding cache hit: ${query}`);
      return cached;
    }

    const apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY');

    // Try Google Maps first if API key is available
    if (apiKey) {
      try {
        this.logger.debug('Trying Google Maps geocoding', { address: query });
        return await this.geocodeWithGoogle(query, apiKey, city);
      } catch (error) {
        this.logger.warn('Google Maps geocoding failed, falling back to OpenStreetMap', {
          address: query,
          error: error instanceof Error ? error : new Error(String(error))
        });
      }
    } else {
      this.logger.debug('No Google Maps API key, using OpenStreetMap directly', { address: query });
    }

    // Fallback to OpenStreetMap Nominatim
    return await this.geocodeWithNominatim(query, city);
  }

  /**
   * Geocode using Google Maps API
   */
  private async geocodeWithGoogle(query: string, apiKey: string, city?: string): Promise<GeocodeResult> {
    const response = await axios.get(this.googleMapsApiUrl, {
      params: {
        address: query,
        key: apiKey,
        language: 'fr'
      }
    });

    if (response.data.status !== 'OK' || !response.data.results?.length) {
      throw new HttpException(
        `Google geocoding failed: ${response.data.status}`,
        HttpStatus.BAD_REQUEST
      );
    }

    const result = response.data.results[0];
    const location = result.geometry.location;

    // Extract city from address components
    const cityComponent = result.address_components.find((comp: any) =>
      comp.types.includes('locality') || comp.types.includes('administrative_area_level_1')
    );

    const geocodeResult: GeocodeResult = {
      latitude: location.lat,
      longitude: location.lng,
      city: cityComponent?.long_name || city || 'Unknown',
      formattedAddress: result.formatted_address
    };

    // Cache for configured TTL (default 30 days)
    const ttlDays = this.configService.get<number>('GOOGLE_GEOCODING_CACHE_TTL_DAYS', 30);
    this.setCache(`geocode:${query}`, geocodeResult, ttlDays);

    this.logger.info('Address geocoded with Google Maps', {
      address: query,
      latitude: geocodeResult.latitude,
      longitude: geocodeResult.longitude,
      city: geocodeResult.city
    });

    return geocodeResult;
  }

  /**
   * Geocode using OpenStreetMap Nominatim API (fallback gratuit)
   */
  private async geocodeWithNominatim(query: string, city?: string): Promise<GeocodeResult> {
    try {
      const response = await axios.get(`${this.nominatimApiUrl}/search`, {
        params: {
          q: query,
          format: 'json',
          addressdetails: 1,
          limit: 1,
          'accept-language': 'fr'
        },
        headers: {
          'User-Agent': 'LeBonPlan-Logistics-Service/1.0' // Required by Nominatim ToS
        }
      });

      if (!response.data || response.data.length === 0) {
        throw new HttpException(
          'OpenStreetMap geocoding: no results found',
          HttpStatus.NOT_FOUND
        );
      }

      const result = response.data[0];

      // Extract city from address
      const nominatimCity = result.address?.city ||
                           result.address?.town ||
                           result.address?.village ||
                           result.address?.county ||
                           city ||
                           'Unknown';

      const geocodeResult: GeocodeResult = {
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        city: nominatimCity,
        formattedAddress: result.display_name
      };

      // Cache
      const ttlDays = this.configService.get<number>('GOOGLE_GEOCODING_CACHE_TTL_DAYS', 30);
      this.setCache(`geocode:${query}`, geocodeResult, ttlDays);

      this.logger.info('Address geocoded with OpenStreetMap', {
        address: query,
        latitude: geocodeResult.latitude,
        longitude: geocodeResult.longitude,
        city: geocodeResult.city
      });

      return geocodeResult;

    } catch (error) {
      this.logger.error('OpenStreetMap geocoding error',
        error instanceof Error ? error : new Error(String(error)),
        { address: query }
      );

      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Geocoding service unavailable',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
  }

  /**
   * Reverse geocoding: coords → city + address
   * Essaie Google Maps en premier, fallback sur OpenStreetMap si échec
   */
  async reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodeResult> {
    const cacheKey = `reverse:${latitude},${longitude}`;

    // Check cache
    const cached = this.getFromCache<ReverseGeocodeResult>(cacheKey);
    if (cached) {
      this.logger.debug(`Reverse geocoding cache hit: ${latitude},${longitude}`);
      return cached;
    }

    const apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY');

    // Try Google Maps first if API key is available
    if (apiKey) {
      try {
        this.logger.debug('Trying Google Maps reverse geocoding', { latitude, longitude });
        return await this.reverseGeocodeWithGoogle(latitude, longitude, apiKey);
      } catch (error) {
        this.logger.warn('Google Maps reverse geocoding failed, falling back to OpenStreetMap', {
          latitude,
          longitude,
          error: error instanceof Error ? error : new Error(String(error))
        });
      }
    } else {
      this.logger.debug('No Google Maps API key, using OpenStreetMap directly', { latitude, longitude });
    }

    // Fallback to OpenStreetMap Nominatim
    return await this.reverseGeocodeWithNominatim(latitude, longitude);
  }

  /**
   * Reverse geocode using Google Maps API
   */
  private async reverseGeocodeWithGoogle(latitude: number, longitude: number, apiKey: string): Promise<ReverseGeocodeResult> {
    const response = await axios.get(this.googleMapsApiUrl, {
      params: {
        latlng: `${latitude},${longitude}`,
        key: apiKey,
        language: 'fr'
      }
    });

    if (response.data.status !== 'OK' || !response.data.results?.length) {
      throw new HttpException(
        `Google reverse geocoding failed: ${response.data.status}`,
        HttpStatus.BAD_REQUEST
      );
    }

    const result = response.data.results[0];

    // Extract city
    const cityComponent = result.address_components.find((comp: any) =>
      comp.types.includes('locality') || comp.types.includes('administrative_area_level_1')
    );

    const reverseResult: ReverseGeocodeResult = {
      city: cityComponent?.long_name || 'Unknown',
      formattedAddress: result.formatted_address
    };

    // Cache
    const ttlDays = this.configService.get<number>('GOOGLE_GEOCODING_CACHE_TTL_DAYS', 30);
    this.setCache(`reverse:${latitude},${longitude}`, reverseResult, ttlDays);

    this.logger.info('Reverse geocoding with Google Maps', {
      latitude,
      longitude,
      city: reverseResult.city
    });

    return reverseResult;
  }

  /**
   * Reverse geocode using OpenStreetMap Nominatim API (fallback gratuit)
   */
  private async reverseGeocodeWithNominatim(latitude: number, longitude: number): Promise<ReverseGeocodeResult> {
    try {
      const response = await axios.get(`${this.nominatimApiUrl}/reverse`, {
        params: {
          lat: latitude,
          lon: longitude,
          format: 'json',
          addressdetails: 1,
          'accept-language': 'fr'
        },
        headers: {
          'User-Agent': 'LeBonPlan-Logistics-Service/1.0' // Required by Nominatim ToS
        }
      });

      if (!response.data) {
        throw new HttpException(
          'OpenStreetMap reverse geocoding: no results found',
          HttpStatus.NOT_FOUND
        );
      }

      const result = response.data;

      // Extract city from address
      const nominatimCity = result.address?.city ||
                           result.address?.town ||
                           result.address?.village ||
                           result.address?.county ||
                           'Unknown';

      const reverseResult: ReverseGeocodeResult = {
        city: nominatimCity,
        formattedAddress: result.display_name
      };

      // Cache
      const ttlDays = this.configService.get<number>('GOOGLE_GEOCODING_CACHE_TTL_DAYS', 30);
      this.setCache(`reverse:${latitude},${longitude}`, reverseResult, ttlDays);

      this.logger.info('Reverse geocoding with OpenStreetMap', {
        latitude,
        longitude,
        city: reverseResult.city
      });

      return reverseResult;

    } catch (error) {
      this.logger.error('OpenStreetMap reverse geocoding error',
        error instanceof Error ? error : new Error(String(error)),
        { latitude, longitude }
      );

      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Reverse geocoding service unavailable',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
  }

  /**
   * Clear cache for specific key or all cache
   */
  clearCache(key?: string): void {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }

  /**
   * Get from cache if not expired
   */
  private getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() < cached.exp) {
      return cached.data as T;
    }
    if (cached) {
      this.cache.delete(key); // Expired
    }
    return null;
  }

  /**
   * Set cache with TTL in days
   */
  private setCache(key: string, data: any, ttlDays: number): void {
    const exp = Date.now() + (ttlDays * 24 * 60 * 60 * 1000);
    this.cache.set(key, { data, exp });
  }
}
