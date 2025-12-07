import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from './config-hierarchy.service';
import axios from 'axios';

export interface DistanceResult {
  distanceMeters: number;
  distanceKm: number;
  distanceText: string;
  source: 'google' | 'haversine';
}

/**
 * Service de calcul de distance entre deux points
 * Utilise Google Distance Matrix API avec fallback Haversine
 */
@Injectable()
export class DistanceService {
  private readonly googleDistanceMatrixUrl = 'https://maps.googleapis.com/maps/api/distancematrix/json';
  private readonly cache = new Map<string, { data: DistanceResult; exp: number }>();

  constructor(
    private readonly configService: ConfigService,
    private readonly configHierarchyService: ConfigHierarchyService,
    private readonly logger: LoggerService
  ) { }

  /**
   * Calculer distance entre deux points (coords)
   * Tente Google Distance Matrix, fallback sur Haversine si erreur
   */
  async calculateDistance(
    fromLat: number,
    fromLng: number,
    toLat: number,
    toLng: number
  ): Promise<DistanceResult> {
    const cacheKey = `dist:${fromLat},${fromLng}-${toLat},${toLng}`;

    // Check cache
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      this.logger.debug('Distance cache hit');
      return cached;
    }

    // Récupérer la clé API depuis la base de données (settings) ou les variables d'environnement
    const apiKey = await this.configHierarchyService.get<string>('GOOGLE_MAPS_API_KEY');
    const useHaversineFallback = await this.configHierarchyService.get<boolean>('USE_HAVERSINE_FALLBACK', true);

    // Try Google Distance Matrix first if API key available
    if (apiKey && apiKey !== 'YOUR_GOOGLE_MAPS_API_KEY_HERE' && apiKey.trim() !== '') {
      try {
        const googleResult = await this.calculateDistanceGoogle(fromLat, fromLng, toLat, toLng, apiKey);

        // Cache
        const ttlDays = await this.configHierarchyService.get<number>('GOOGLE_DISTANCE_MATRIX_CACHE_TTL_DAYS', 7);
        this.setCache(cacheKey, googleResult, ttlDays);

        return googleResult;
      } catch (error) {
        this.logger.warn('Google Distance Matrix failed, falling back to Haversine', {
          error: error.message
        });

        if (!useHaversineFallback) {
          throw error;
        }
      }
    }

    // Fallback to Haversine
    const haversineResult = this.calculateDistanceHaversine(fromLat, fromLng, toLat, toLng);

    // Cache Haversine result too (shorter TTL)
    this.setCache(cacheKey, haversineResult, 1); // 1 day TTL for Haversine

    return haversineResult;
  }

  /**
   * Google Distance Matrix API (distance réelle sur route)
   */
  private async calculateDistanceGoogle(
    fromLat: number,
    fromLng: number,
    toLat: number,
    toLng: number,
    apiKey: string
  ): Promise<DistanceResult> {
    try {
      const response = await axios.get(this.googleDistanceMatrixUrl, {
        params: {
          origins: `${fromLat},${fromLng}`,
          destinations: `${toLat},${toLng}`,
          key: apiKey,
          language: 'fr'
        }
      });

      if (response.data.status !== 'OK') {
        throw new HttpException(
          `Distance Matrix failed: ${response.data.status}`,
          HttpStatus.BAD_REQUEST
        );
      }

      const element = response.data.rows[0]?.elements[0];

      if (!element || element.status !== 'OK') {
        throw new HttpException(
          'Distance calculation failed',
          HttpStatus.BAD_REQUEST
        );
      }

      const distanceMeters = element.distance.value;
      const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10; // 1 decimal

      this.logger.info('Distance calculated via Google', {
        from: `${fromLat},${fromLng}`,
        to: `${toLat},${toLng}`,
        distanceKm
      });

      return {
        distanceMeters,
        distanceKm,
        distanceText: element.distance.text,
        source: 'google'
      };

    } catch (error) {
      this.logger.error('Google Distance Matrix error', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  /**
   * Haversine formula (distance à vol d'oiseau)
   * Approximation quand Google Maps n'est pas disponible
   */
  private calculateDistanceHaversine(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): DistanceResult {
    const R = 6371; // Rayon de la Terre en km

    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) *
      Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceKm = Math.round(R * c * 10) / 10; // 1 decimal
    const distanceMeters = Math.round(distanceKm * 1000);

    this.logger.info('Distance calculated via Haversine (approximation)', {
      from: `${lat1},${lon1}`,
      to: `${lat2},${lon2}`,
      distanceKm
    });

    return {
      distanceMeters,
      distanceKm,
      distanceText: `${distanceKm} km`,
      source: 'haversine'
    };
  }

  /**
   * Convert degrees to radians
   */
  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  /**
   * Clear cache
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
  private getFromCache(key: string): DistanceResult | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() < cached.exp) {
      return cached.data;
    }
    if (cached) {
      this.cache.delete(key);
    }
    return null;
  }

  /**
   * Set cache with TTL in days
   */
  private setCache(key: string, data: DistanceResult, ttlDays: number): void {
    const exp = Date.now() + (ttlDays * 24 * 60 * 60 * 1000);
    this.cache.set(key, { data, exp });
  }
}
