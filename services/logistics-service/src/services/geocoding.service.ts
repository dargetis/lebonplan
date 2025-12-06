import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import axios from 'axios';

/**
 * Google Places API (New) Address Component structure
 * Based on Google Places API (New) documentation
 * https://developers.google.com/maps/documentation/places/web-service/place-details
 * Note: addressComponents still use long_name/short_name format
 */
export interface GoogleAddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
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

    const apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      throw new HttpException(
        'Google Maps API key is required for place details',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }

    try {
      // Use new Places API endpoint
      const response = await axios.get(`https://places.googleapis.com/v1/places/${placeId}`, {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'formattedAddress,addressComponents,id,displayName'
        },
        params: {
          languageCode: 'fr'
        }
      });

      if (!response.data) {
        throw new HttpException(
          'Google Places Details failed: no data returned',
          HttpStatus.BAD_REQUEST
        );
      }

      const result = response.data as GooglePlaceDetailsResponse;

      // Extract address components
      const addressComponents: GoogleAddressComponent[] = result.addressComponents || [];

      // Extract city (addressComponents still use long_name in new API)
      const cityComponent = addressComponents.find((comp: GoogleAddressComponent) =>
        comp.types.includes('locality')
      ) || addressComponents.find((comp: GoogleAddressComponent) =>
        comp.types.includes('administrative_area_level_1')
      );

      // Extract country
      const countryComponent = addressComponents.find((comp: GoogleAddressComponent) =>
        comp.types.includes('country')
      );

      // Extract district (sublocality or neighborhood)
      const districtComponent = addressComponents.find((comp: GoogleAddressComponent) =>
        comp.types.includes('sublocality') || comp.types.includes('sublocality_level_1')
      ) || addressComponents.find((comp: GoogleAddressComponent) =>
        comp.types.includes('neighborhood')
      );

      const placeDetails: PlaceDetailsResult = {
        formattedAddress: result.formattedAddress || '',
        addressComponents: addressComponents,
        city: cityComponent?.long_name || 'Unknown',
        country: countryComponent?.long_name || 'Unknown',
        district: districtComponent?.long_name,
        // Plus de latitude/longitude ici, le frontend les fournit
      };

      // Cache for configured TTL (default 30 days)
      const ttlDays = this.configService.get<number>('GOOGLE_GEOCODING_CACHE_TTL_DAYS', 30);
      this.setCache(cacheKey, placeDetails, ttlDays);

      this.logger.info('Place details retrieved from Google Places (New API)', {
        placeId,
        city: placeDetails.city,
        country: placeDetails.country
      });

      return placeDetails;
    } catch (error) {
      this.logger.error('Google Places Details API error',
        error instanceof Error ? error : new Error(String(error)),
        { placeId }
      );

      if (error instanceof HttpException) {
        throw error;
      }

      // Handle axios errors
      if (axios.isAxiosError(error) && error.response) {
        throw new HttpException(
          `Google Places API error: ${error.response.status} - ${error.response.statusText}`,
          error.response.status || HttpStatus.BAD_REQUEST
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
