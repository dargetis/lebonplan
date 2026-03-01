import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from './config-hierarchy.service';

export interface PriceTier {
  minWeightGrams: number;
  maxWeightGrams: number | null; // null = infinite
  pricePerKm: number;
}

/**
 * Service de gestion des paliers de prix intra-ville
 * Validation et récupération du prix/km selon le poids
 */
@Injectable()
export class PricingTiersService {
  constructor(
    private readonly configService: ConfigHierarchyService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Get price per km for a given weight
   */
  async getPricePerKmForWeight(weightGrams: number): Promise<number> {
    const tiers = await this.getPriceTiers();

    // Find matching tier
    const tier = tiers.find(t =>
      weightGrams >= t.minWeightGrams &&
      (t.maxWeightGrams === null || weightGrams < t.maxWeightGrams)
    );

    if (!tier) {
      this.logger.error(
        'No pricing tier found for weight',
        new Error(`No tier for ${weightGrams}g`),
        { weightGrams }
      );
      throw new HttpException(
        `No pricing tier found for weight ${weightGrams} g`,
        HttpStatus.BAD_REQUEST
      );
    }

    this.logger.debug('Pricing tier matched', {
      weightGrams,
      tier,
      pricePerKm: tier.pricePerKm
    });

    return tier.pricePerKm;
  }

  /**
   * Get all price tiers from config
   */
  async getPriceTiers(): Promise<PriceTier[]> {
    const tiersJson = await this.configService.get<any>('INTRA_CITY_PRICE_TIERS_FCFA');

    if (!tiersJson) {
      throw new HttpException(
        'INTRA_CITY_PRICE_TIERS_FCFA not configured',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }

    // Parse if string
    const tiers: PriceTier[] = typeof tiersJson === 'string'
      ? JSON.parse(tiersJson)
      : tiersJson;

    // Validate tiers
    this.validatePriceTiers(tiers);

    return tiers;
  }

  /**
   * Validate price tiers structure
   * Rules:
   * 1. First tier must start at 0
   * 2. No overlaps: tier[i].maxWeightGrams === tier[i+1].minWeightGrams
   * 3. Only last tier can have maxWeightGrams: null
   * 4. All pricePerKm must be > 0
   */
  validatePriceTiers(tiers: PriceTier[]): void {
    if (!Array.isArray(tiers) || tiers.length === 0) {
      throw new HttpException(
        'Invalid price tiers: must be a non-empty array',
        HttpStatus.BAD_REQUEST
      );
    }

    // Rule 1: First tier starts at 0
    if (tiers[0].minWeightGrams !== 0) {
      throw new HttpException(
        'Invalid price tiers: first tier must start at 0 g',
        HttpStatus.BAD_REQUEST
      );
    }

    // Validate each tier
    for (let i = 0; i < tiers.length; i++) {
      const tier = tiers[i];

      // Rule 4: Price must be positive
      if (!tier.pricePerKm || tier.pricePerKm <= 0) {
        throw new HttpException(
          `Invalid price tier ${i}: pricePerKm must be > 0`,
          HttpStatus.BAD_REQUEST
        );
      }

      // Rule 2: No overlaps (check continuity)
      if (i < tiers.length - 1) {
        const nextTier = tiers[i + 1];
        if (tier.maxWeightGrams !== nextTier.minWeightGrams) {
          throw new HttpException(
            `Invalid price tiers: gap or overlap detected between tier ${i} and ${i + 1}`,
            HttpStatus.BAD_REQUEST
          );
        }
      }

      // Rule 3: Only last tier can have null maxWeightGrams
      if (i < tiers.length - 1 && tier.maxWeightGrams === null) {
        throw new HttpException(
          `Invalid price tiers: only last tier can have maxWeightGrams: null`,
          HttpStatus.BAD_REQUEST
        );
      }
    }

    // Last tier must have maxWeightGrams: null
    if (tiers[tiers.length - 1].maxWeightGrams !== null) {
      throw new HttpException(
        'Invalid price tiers: last tier must have maxWeightGrams: null',
        HttpStatus.BAD_REQUEST
      );
    }

    this.logger.debug('Price tiers validated successfully', { tiersCount: tiers.length });
  }

  /**
   * Calculate intra-city price
   */
  async calculateIntraCityPrice(distanceKm: number, weightGrams: number): Promise<number> {
    const pricePerKm = await this.getPricePerKmForWeight(weightGrams);
    const price = Math.round(distanceKm * pricePerKm);

    this.logger.info('Intra-city price calculated', {
      distanceKm,
      weightGrams,
      pricePerKm,
      price
    });

    return price;
  }
}
