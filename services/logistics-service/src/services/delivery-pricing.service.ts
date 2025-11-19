import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { DistanceService } from './distance.service';
import { PricingTiersService } from './pricing-tiers.service';
import { AgencyPricingRepositoryService } from '../repositories/agency-pricing.repository';
import { RelayPointRepositoryService } from '../repositories/relay-point.repository';
import { TransporterRepositoryService } from '../repositories/transporter.repository';
import { AnnounceService } from '../application/ports/announce.service';
import { ANNOUNCE_SERVICE } from '../modules/shared.module';

export type StepType = 'SELLER_DEPOSIT' | 'INTRA_CITY_TRANSFER' | 'INTER_CITY_TRANSPORT' | 'BUYER_PICKUP';
export type PaidBy = 'BUYER' | 'SELLER' | 'FREE';

export interface DeliveryStep {
  step: number;
  type: StepType;
  description: string;
  relayPoint?: {
    id: string;
    name: string;
    address: string;
    city: string;
  };
  from?: {
    id: string;
    name: string;
    city: string;
  };
  to?: {
    id: string;
    name: string;
    city: string;
  };
  transporter?: {
    id: string;
    name: string;
  };
  stepPriceFCFA: number;
  paidBy: PaidBy;
  distanceKm?: number;
  distanceText?: string;
  pricePerKm?: number;
  pricePerKg?: number;
}

export interface DeliveryRoute {
  routeId: string;
  steps: DeliveryStep[];
  weightKg: number;
  buyerPriceFCFA: number;
  sellerPriceFCFA: number;
  totalPriceFCFA: number;
  estimatedDays: number;
}

export interface CalculateRoutesResponse {
  routes: DeliveryRoute[];
  count: number;
}

/**
 * Service principal de calcul des prix de livraison
 * Retourne le format avec steps détaillées et prix séparés (BUYER/SELLER)
 */
@Injectable()
export class DeliveryPricingService {
  constructor(
    private readonly distanceService: DistanceService,
    private readonly pricingTiersService: PricingTiersService,
    private readonly agencyPricingRepository: AgencyPricingRepositoryService,
    private readonly relayPointRepository: RelayPointRepositoryService,
    private readonly transporterRepository: TransporterRepositoryService,
    @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Calculate all available delivery routes (main endpoint logic)
   */
  async calculateDeliveryRoutes(params: {
    announceId: string;
    buyerSelectedRelayPointId: string;
  }): Promise<CalculateRoutesResponse> {
    const { announceId, buyerSelectedRelayPointId } = params;

    this.logger.info('Calculating delivery routes', params);

    // 1. Récupérer l'annonce
    const announce = await this.announceService.getAnnounceById(announceId);
    if (!announce) {
      throw new HttpException(
        `Announcement ${announceId} not found`,
        HttpStatus.NOT_FOUND
      );
    }

    // 2. Valider les données de l'annonce
    const weightKg = announce.dimensions?.weightKg;
    if (!weightKg || weightKg <= 0) {
      throw new HttpException(
        'Announcement has invalid weight',
        HttpStatus.BAD_REQUEST
      );
    }

    const sellerRelayPointIds = announce.sellerDepositRelayPointIds || [];
    if (sellerRelayPointIds.length === 0) {
      throw new HttpException(
        'Announcement has no seller deposit relay points configured',
        HttpStatus.BAD_REQUEST
      );
    }

    // 3. Récupérer le relay point acheteur
    const buyerRelayPoint = await this.relayPointRepository.findById(buyerSelectedRelayPointId);
    if (!buyerRelayPoint) {
      throw new HttpException(
        `Buyer relay point ${buyerSelectedRelayPointId} not found`,
        HttpStatus.NOT_FOUND
      );
    }

    // 4. Récupérer tous les relay points vendeur
    const sellerRelayPoints = await Promise.all(
      sellerRelayPointIds.map(id => this.relayPointRepository.findById(id))
    );

    const validSellerRelayPoints = sellerRelayPoints.filter(rp => rp !== null);
    if (validSellerRelayPoints.length === 0) {
      throw new HttpException(
        'No valid seller relay points found',
        HttpStatus.NOT_FOUND
      );
    }

    // 5. Calculer une route pour chaque point vendeur
    const routes: DeliveryRoute[] = [];

    for (const sellerRelayPoint of validSellerRelayPoints) {
      try {
        const route = await this.calculateSingleRoute({
          sellerRelayPoint: sellerRelayPoint!,
          buyerRelayPoint,
          weightKg
        });
        routes.push(route);
      } catch (error) {
        this.logger.warn(
          'Failed to calculate route for seller relay point',
          {
            sellerRelayPointId: sellerRelayPoint!.id,
            error: error instanceof Error ? error : new Error(String(error))
          }
        );
        // Continue avec les autres points
      }
    }

    if (routes.length === 0) {
      throw new HttpException(
        'No delivery routes available',
        HttpStatus.NOT_FOUND
      );
    }

    // 6. Trier par prix total (cheapest first)
    routes.sort((a, b) => a.totalPriceFCFA - b.totalPriceFCFA);

    this.logger.info('Routes calculated successfully', {
      routesCount: routes.length,
      announceId
    });

    return {
      routes,
      count: routes.length
    };
  }

  /**
   * Calculate a single route between seller and buyer relay points
   */
  private async calculateSingleRoute(params: {
    sellerRelayPoint: any;
    buyerRelayPoint: any;
    weightKg: number;
  }): Promise<DeliveryRoute> {
    const { sellerRelayPoint, buyerRelayPoint, weightKg } = params;

    const sellerCity = sellerRelayPoint.city.toLowerCase().trim();
    const buyerCity = buyerRelayPoint.city.toLowerCase().trim();

    // Déterminer le type de livraison
    if (sellerCity === buyerCity) {
      return this.calculateIntraCityRoute({
        sellerRelayPoint,
        buyerRelayPoint,
        weightKg
      });
    } else {
      return this.calculateInterCityRoute({
        sellerRelayPoint,
        buyerRelayPoint,
        weightKg
      });
    }
  }

  /**
   * Calculate INTRA-CITY route (same city)
   */
  private async calculateIntraCityRoute(params: {
    sellerRelayPoint: any;
    buyerRelayPoint: any;
    weightKg: number;
  }): Promise<DeliveryRoute> {
    const { sellerRelayPoint, buyerRelayPoint, weightKg } = params;

    const steps: DeliveryStep[] = [];

    // Step 1: SELLER_DEPOSIT (gratuit)
    steps.push({
      step: 1,
      type: 'SELLER_DEPOSIT',
      description: 'Vendeur dépose au point relais',
      relayPoint: {
        id: sellerRelayPoint.id,
        name: sellerRelayPoint.name,
        address: sellerRelayPoint.address,
        city: sellerRelayPoint.city
      },
      stepPriceFCFA: 0,
      paidBy: 'FREE'
    });

    // Step 2: INTRA_CITY_TRANSFER (payé par acheteur)
    const distanceResult = await this.distanceService.calculateDistance(
      Number(sellerRelayPoint.latitude),
      Number(sellerRelayPoint.longitude),
      Number(buyerRelayPoint.latitude),
      Number(buyerRelayPoint.longitude)
    );

    const pricePerKm = await this.pricingTiersService.getPricePerKmForWeight(weightKg);
    const transferPrice = Math.round(distanceResult.distanceKm * pricePerKm);

    steps.push({
      step: 2,
      type: 'INTRA_CITY_TRANSFER',
      description: `Transport dans ${sellerRelayPoint.city}`,
      from: {
        id: sellerRelayPoint.id,
        name: sellerRelayPoint.name,
        city: sellerRelayPoint.city
      },
      to: {
        id: buyerRelayPoint.id,
        name: buyerRelayPoint.name,
        city: buyerRelayPoint.city
      },
      stepPriceFCFA: transferPrice,
      paidBy: 'BUYER',
      distanceKm: distanceResult.distanceKm,
      distanceText: distanceResult.distanceText,
      pricePerKm
    });

    // Step 3: BUYER_PICKUP (gratuit)
    steps.push({
      step: 3,
      type: 'BUYER_PICKUP',
      description: 'Acheteur récupère le colis',
      relayPoint: {
        id: buyerRelayPoint.id,
        name: buyerRelayPoint.name,
        address: buyerRelayPoint.address,
        city: buyerRelayPoint.city
      },
      stepPriceFCFA: 0,
      paidBy: 'FREE'
    });

    const buyerPriceFCFA = transferPrice;
    const sellerPriceFCFA = 0;

    return {
      routeId: `intra-${sellerRelayPoint.id}`,
      steps,
      weightKg,
      buyerPriceFCFA,
      sellerPriceFCFA,
      totalPriceFCFA: buyerPriceFCFA,
      estimatedDays: 1
    };
  }

  /**
   * Calculate INTER-CITY route (different cities)
   */
  private async calculateInterCityRoute(params: {
    sellerRelayPoint: any;
    buyerRelayPoint: any;
    weightKg: number;
  }): Promise<DeliveryRoute> {
    const { sellerRelayPoint, buyerRelayPoint, weightKg } = params;

    // Trouver les routes d'agence disponibles
    const agencyRoutes = await this.agencyPricingRepository.findAvailableRoutes({
      fromCity: sellerRelayPoint.city,
      toRelayPointId: buyerRelayPoint.id,
      maxWeightKg: weightKg
    });

    if (agencyRoutes.length === 0) {
      throw new HttpException(
        `No inter-city routes available from ${sellerRelayPoint.city} to ${buyerRelayPoint.city}`,
        HttpStatus.NOT_FOUND
      );
    }

    // Prendre la première route disponible (pourrait être amélioré pour comparer)
    const agencyRoute = agencyRoutes[0];

    // Récupérer le relay point de l'agence de départ
    const agencyFromRelayPoint = await this.relayPointRepository.findById(agencyRoute.fromRelayPointId);
    if (!agencyFromRelayPoint) {
      throw new HttpException(
        'Agency departure relay point not found',
        HttpStatus.NOT_FOUND
      );
    }

    const steps: DeliveryStep[] = [];
    let sellerPriceFCFA = 0;

    // Step 1: SELLER_DEPOSIT
    steps.push({
      step: 1,
      type: 'SELLER_DEPOSIT',
      description: sellerRelayPoint.id === agencyFromRelayPoint.id
        ? "Vendeur dépose à l'agence"
        : "Vendeur dépose au point relais",
      relayPoint: {
        id: sellerRelayPoint.id,
        name: sellerRelayPoint.name,
        address: sellerRelayPoint.address,
        city: sellerRelayPoint.city
      },
      stepPriceFCFA: 0,
      paidBy: 'FREE'
    });

    // Step 2 (optionnel): INTRA_CITY_TRANSFER si le point vendeur != point agence
    let currentStepNumber = 2;
    if (sellerRelayPoint.id !== agencyFromRelayPoint.id) {
      const transferDistance = await this.distanceService.calculateDistance(
        Number(sellerRelayPoint.latitude),
        Number(sellerRelayPoint.longitude),
        Number(agencyFromRelayPoint.latitude),
        Number(agencyFromRelayPoint.longitude)
      );

      const pricePerKm = await this.pricingTiersService.getPricePerKmForWeight(weightKg);
      const transferPrice = Math.round(transferDistance.distanceKm * pricePerKm);
      sellerPriceFCFA += transferPrice;

      steps.push({
        step: currentStepNumber,
        type: 'INTRA_CITY_TRANSFER',
        description: "Transfert vers agence " + agencyFromRelayPoint.name,
        from: {
          id: sellerRelayPoint.id,
          name: sellerRelayPoint.name,
          city: sellerRelayPoint.city
        },
        to: {
          id: agencyFromRelayPoint.id,
          name: agencyFromRelayPoint.name,
          city: agencyFromRelayPoint.city
        },
        stepPriceFCFA: transferPrice,
        paidBy: 'SELLER',
        distanceKm: transferDistance.distanceKm,
        distanceText: transferDistance.distanceText,
        pricePerKm
      });

      currentStepNumber++;
    }

    // Step INTER_CITY_TRANSPORT
    const agencyPrice = agencyRoute.pricePerKgFCFA * weightKg;

    // Note: agencyId identifie maintenant l'agence qui gère le transport
    // Plus besoin de récupérer un transporteur spécifique car c'est l'agence qui gère

    steps.push({
      step: currentStepNumber,
      type: 'INTER_CITY_TRANSPORT',
      description: `Transport inter-ville`,
      from: {
        id: agencyFromRelayPoint.id,
        name: agencyFromRelayPoint.name,
        city: agencyFromRelayPoint.city
      },
      to: {
        id: buyerRelayPoint.id,
        name: buyerRelayPoint.name,
        city: buyerRelayPoint.city
      },
      stepPriceFCFA: agencyPrice,
      paidBy: 'BUYER',
      pricePerKg: agencyRoute.pricePerKgFCFA
    });

    currentStepNumber++;

    // Step final: BUYER_PICKUP
    steps.push({
      step: currentStepNumber,
      type: 'BUYER_PICKUP',
      description: 'Acheteur récupère le colis',
      relayPoint: {
        id: buyerRelayPoint.id,
        name: buyerRelayPoint.name,
        address: buyerRelayPoint.address,
        city: buyerRelayPoint.city
      },
      stepPriceFCFA: 0,
      paidBy: 'FREE'
    });

    const buyerPriceFCFA = agencyPrice;
    const totalPriceFCFA = buyerPriceFCFA; // Seulement ce que l'acheteur paie

    return {
      routeId: `${agencyRoute.agencyId}-${sellerRelayPoint.id}`,
      steps,
      weightKg,
      buyerPriceFCFA,
      sellerPriceFCFA,
      totalPriceFCFA,
      estimatedDays: agencyRoute.estimatedDays || 2
    };
  }

  /**
   * Get transporter info
   */
  private async getTransporterInfo(transporterId: string): Promise<{ id: string; name: string } | null> {
    try {
      const transporter = await this.transporterRepository.findById(transporterId);
      if (!transporter) {
        return null;
      }
      return {
        id: transporter.id,
        name: transporter.name
      };
    } catch (error) {
      this.logger.warn(
        'Failed to fetch transporter info',
        {
          transporterId,
          error: error instanceof Error ? error : new Error(String(error))
        }
      );
      return null;
    }
  }
}
