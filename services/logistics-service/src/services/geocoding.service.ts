import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from './config-hierarchy.service';
import axios from 'axios';

/**
 * Google Places API (New) Address Component structure
 * Based on Google Places API (New) documentation
 * https://developers.google.com/maps/documentation/places/web-service/place-details
 * Note: addressComponents still use long_name/short_name format
 */
export interface GoogleAddressComponent {
  long_name?: string; // Old API format
  short_name?: string; // Old API format
  longText?: string; // New API format
  shortText?: string; // New API format
  types?: string[];
  languageCode?: string;
}

/**
 * Google Places API (New) Location structure
 */
export interface GoogleLocation {
  latitude: number; // New API uses latitude instead of lat
  longitude: number; // New API uses longitude instead of lng
}

/**
 * Google Places API (New) Geometry structure
 */
export interface GoogleGeometry {
  location: GoogleLocation;
  viewport?: {
    low: GoogleLocation;
    high: GoogleLocation;
  };
}

/**
 * Google Places API (New) Place Details Response structure
 */
export interface GooglePlaceDetailsResponse {
  formattedAddress: string; // camelCase in new API
  addressComponents: GoogleAddressComponent[]; // camelCase in new API
  location: GoogleLocation; // Direct location in new API (not geometry.location)
  id: string; // New API uses id instead of place_id
  displayName?: {
    text: string;
    languageCode: string;
  };
  [key: string]: any; // Allow other fields
}

/**
 * Place Details Result - normalized structure returned by getPlaceDetails()
 */
export interface PlaceDetailsResult {
  formattedAddress: string;
  addressComponents: GoogleAddressComponent[];
  city: string;
  country: string;
  district?: string;
  // Plus de latitude/longitude, le frontend les fournit
}

/**
 * Service de géocodage pour récupérer les détails de lieux Google Places
 * Utilise la nouvelle API Google Places (New)
 */
@Injectable()
export class GeocodingService {
  private readonly cache = new Map<string, { data: any; exp: number }>();

  constructor(
    private readonly configService: ConfigService,
    private readonly configHierarchyService: ConfigHierarchyService,
    private readonly logger: LoggerService
  ) { }

  /**
   * Get place details from Google Places API (New) using placeId
   * Returns formatted address, address components, city, country, district, and coordinates
   * Uses the new Places API: https://places.googleapis.com/v1/places/{placeId}
   */
  async getPlaceDetails(placeId: string): Promise<PlaceDetailsResult> {
    const cacheKey = `place_details:${placeId}`;

    // Check cache
    const cached = this.getFromCache<PlaceDetailsResult>(cacheKey);
    if (cached) {
      this.logger.debug(`Place details cache hit: ${placeId}`);
      return cached;
    }

    // Récupérer la clé API depuis la base de données (settings) ou les variables d'environnement
    const apiKey = await this.configHierarchyService.get<string>('GOOGLE_MAPS_API_KEY');
    if (!apiKey || apiKey === 'YOUR_GOOGLE_MAPS_API_KEY_HERE' || apiKey.trim() === '') {
      throw new HttpException(
        'Google Maps API key is required for place details. Please configure it in settings or environment variables.',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }

    try {
      // Use new Places API endpoint
      const url = `https://places.googleapis.com/v1/places/${placeId}`;
      const requestConfig = {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'formattedAddress,addressComponents,id,displayName'
        },
        params: {
          languageCode: 'fr'
        },
        timeout: 10000, // 10 secondes timeout
      };

      this.logger.debug('Calling Google Places API', {
        placeId,
        url,
        hasApiKey: !!apiKey,
        apiKeyLength: apiKey?.length,
        headers: {
          'Content-Type': requestConfig.headers['Content-Type'],
          'X-Goog-Api-Key': '***masked***',
          'X-Goog-FieldMask': requestConfig.headers['X-Goog-FieldMask'],
        },
      });

      const response = await axios.get(url, requestConfig);

      if (!response.data) {
        throw new HttpException(
          'Google Places Details failed: no data returned',
          HttpStatus.BAD_REQUEST
        );
      }

      const result = response.data as GooglePlaceDetailsResponse;

      // Extract address components
      const addressComponents: GoogleAddressComponent[] = result.addressComponents || [];

      // Log pour debug
      this.logger.debug('Extracting address components', {
        placeId,
        componentsCount: addressComponents.length,
        components: addressComponents.map(c => ({
          hasTypes: !!c.types,
          types: c.types,
          hasLongText: !!c.longText,
          hasLongName: !!c.long_name,
          longText: c.longText,
          long_name: c.long_name,
        })),
      });

      // Helper function to safely check if types array includes a value
      const hasType = (comp: GoogleAddressComponent, type: string): boolean => {
        return !!(comp.types && Array.isArray(comp.types) && comp.types.includes(type));
      };

      // Extract city (addressComponents still use long_name in new API)
      const cityComponent = addressComponents.find((comp: GoogleAddressComponent) =>
        hasType(comp, 'locality')
      ) || addressComponents.find((comp: GoogleAddressComponent) =>
        hasType(comp, 'administrative_area_level_1')
      );

      // Extract country
      const countryComponent = addressComponents.find((comp: GoogleAddressComponent) =>
        hasType(comp, 'country')
      );

      // Extract district (sublocality or neighborhood)
      const districtComponent = addressComponents.find((comp: GoogleAddressComponent) =>
        hasType(comp, 'sublocality') || hasType(comp, 'sublocality_level_1')
      ) || addressComponents.find((comp: GoogleAddressComponent) =>
        hasType(comp, 'neighborhood')
      );

      // Helper to get text from component (supports both old and new API formats)
      const getLongText = (comp: GoogleAddressComponent | undefined): string | undefined => {
        if (!comp) return undefined;
        return comp.longText || comp.long_name;
      };

      const city = getLongText(cityComponent);
      const country = getLongText(countryComponent);
      const district = getLongText(districtComponent);

      // Log pour debug
      this.logger.debug('Extracted address details', {
        placeId,
        city,
        country,
        district,
        cityComponent: cityComponent ? { types: cityComponent.types, longText: cityComponent.longText, long_name: cityComponent.long_name } : null,
        countryComponent: countryComponent ? { types: countryComponent.types, longText: countryComponent.longText, long_name: countryComponent.long_name } : null,
      });

      const placeDetails: PlaceDetailsResult = {
        formattedAddress: result.formattedAddress || '',
        addressComponents: addressComponents,
        city: city || 'Unknown',
        country: country || 'Unknown',
        district: district || undefined,
        // Plus de latitude/longitude ici, le frontend les fournit
      };

      // Cache for configured TTL (default 30 days)
      const ttlDays = await this.configHierarchyService.get<number>('GOOGLE_GEOCODING_CACHE_TTL_DAYS', 30);
      this.setCache(cacheKey, placeDetails, ttlDays);

      this.logger.info('Place details retrieved from Google Places (New API)', {
        placeId,
        city: placeDetails.city,
        country: placeDetails.country
      });

      return placeDetails;
    } catch (error) {
      // Log detailed error information
      if (axios.isAxiosError(error)) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        const errorDetails = {
          placeId,
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          url: error.config?.url,
          method: error.config?.method,
          headers: error.config?.headers ? {
            'X-Goog-Api-Key': error.config.headers['X-Goog-Api-Key'] ? '***masked***' : undefined,
            'Content-Type': error.config.headers['Content-Type'],
            'X-Goog-FieldMask': error.config.headers['X-Goog-FieldMask'],
          } : undefined,
          message: errorMessage,
          stack: error instanceof Error ? error.stack : undefined,
        };

        this.logger.error('Google Places Details API error (Axios)', new Error(errorMessage), errorDetails);

        if (error.response) {
          throw new HttpException(
            `Google Places API error: ${error.response.status} - ${error.response.statusText}. ${JSON.stringify(error.response.data)}`,
            error.response.status || HttpStatus.BAD_REQUEST
          );
        }
      } else if (error instanceof HttpException) {
        const errorMessage = (error as any).message || `HTTP ${error.getStatus()}`;
        const httpError = new Error(`HttpException: ${error.getStatus()} - ${errorMessage}`);
        this.logger.error('Google Places Details API error (HttpException)', httpError, {
          placeId,
          status: error.getStatus(),
          message: errorMessage,
          response: (error as any).response,
        });
        throw error;
      } else {
        // Log all possible error properties
        const errorObj = error as any;
        const errorMessage = errorObj?.message || String(error) || 'Unknown error';
        const unknownError = new Error(errorMessage);
        if (errorObj?.stack) {
          unknownError.stack = errorObj.stack;
        }
        this.logger.error('Google Places Details API error (Unknown)', unknownError, {
          placeId,
          errorType: error?.constructor?.name || typeof error,
          message: errorMessage,
          code: errorObj?.code,
          errno: errorObj?.errno,
          syscall: errorObj?.syscall,
          hostname: errorObj?.hostname,
          port: errorObj?.port,
          path: errorObj?.path,
          response: errorObj?.response,
          request: errorObj?.request,
          config: errorObj?.config,
          fullError: JSON.stringify(error, Object.getOwnPropertyNames(error)),
        });

        // Re-throw as HttpException with 503
        throw new HttpException(
          `Google Places API error: ${errorObj?.message || 'Unknown error'}`,
          HttpStatus.SERVICE_UNAVAILABLE
        );
      }

      throw new HttpException(
        'Place details service unavailable',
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
