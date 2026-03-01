import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { DistanceService } from './distance.service';
import { PricingTiersService } from './pricing-tiers.service';
import { AgencyPricingRepository } from '../repositories/agency-pricing.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { CalculatedRoutesRepository } from '../repositories/calculated-routes.repository';
import { AddressRepository } from '../repositories/address.repository';
import { AnnounceService } from '../application/ports/announce.service';
import { ANNOUNCE_SERVICE } from '../modules/shared.module';
import { v4 as uuidv4 } from 'uuid';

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
  pricePerGram?: number;
}

export interface DeliveryRoute {
  routeId: string;
  sellerId: string; // Obligatoire - toujours présent dans les routes stockées
  steps: DeliveryStep[];
  weightGrams: number;
  buyerPriceFCFA: number;
  sellerPriceFCFA: number;
  estimatedDays: number;
}

export interface CalculateRoutesResponse {
  calculatedRoutesId: string;
  routes: DeliveryRoute[];
  count: number;
}

export interface GetCalculatedRoutesResponse {
  routes: DeliveryRoute[];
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
    private readonly agencyPricingRepository: AgencyPricingRepository,
    private readonly relayPointRepository: RelayPointRepository,
    private readonly transporterRepository: TransporterRepository,
    private readonly calculatedRoutesRepository: CalculatedRoutesRepository,
    private readonly addressRepository: AddressRepository,
    @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
    private readonly logger: LoggerService
  ) { }

  /**
   * Calculate all available delivery routes (main endpoint logic)
   * Now supports multiple announcements grouped by seller, uses normalized addresses
   */
  async calculateDeliveryRoutes(params: {
    announceIds: string[];
    buyerAddressId: string;
    buyerSelectedRelayPointId: string;
    sessionId: string;
  }): Promise<CalculateRoutesResponse> {
    const { announceIds, buyerAddressId, buyerSelectedRelayPointId, sessionId } = params;

    this.logger.info('Calculating delivery routes', { announceIds, buyerAddressId, buyerSelectedRelayPointId, sessionId });

    // 1. Vérifier si un calcul existe déjà avec ce sessionId et non expiré
    const existingRoute = await this.calculatedRoutesRepository.findBySessionId(sessionId);
    if (existingRoute) {
      this.logger.info('Found existing calculated routes for sessionId', { sessionId, calculatedRoutesId: existingRoute.id });
      return {
        calculatedRoutesId: existingRoute.id,
        routes: existingRoute.routes as DeliveryRoute[],
        count: existingRoute.routes.length
      };
    }

    // 2. Récupérer l'adresse de l'acheteur
    const buyerAddress = await this.addressRepository.findById(buyerAddressId);
    if (!buyerAddress) {
      throw new HttpException(
        `Buyer address ${buyerAddressId} not found`,
        HttpStatus.NOT_FOUND
      );
    }

    // 3. Récupérer le point relais choisi par l'acheteur
    const buyerRelayPoint = await this.relayPointRepository.findById(buyerSelectedRelayPointId);
    if (!buyerRelayPoint) {
      throw new HttpException(
        `Buyer relay point ${buyerSelectedRelayPointId} not found`,
        HttpStatus.NOT_FOUND
      );
    }

    // 4. Récupérer toutes les annonces
    const announces = await this.announceService.getMultipleAnnounces(announceIds);
    if (announces.length !== announceIds.length) {
      throw new HttpException(
        'Some announcements not found',
        HttpStatus.NOT_FOUND
      );
    }

    // 5. Grouper les annonces par sellerId
    const announcesBySeller = new Map<string, typeof announces>();
    for (const announce of announces) {
      if (!announce.depositAddressId) {
        throw new HttpException(
          `Announcement ${announce.id} has no depositAddressId`,
          HttpStatus.BAD_REQUEST
        );
      }
      if (!announcesBySeller.has(announce.sellerId)) {
        announcesBySeller.set(announce.sellerId, []);
      }
      announcesBySeller.get(announce.sellerId)!.push(announce);
    }

    // 6. Calculer les routes pour chaque groupe de vendeur
    const allRoutes: DeliveryRoute[] = [];

    for (const [sellerId, sellerAnnounces] of announcesBySeller) {
      try {
        const sellerRoutes = await this.calculateRoutesForSeller({
          sellerId,
          announces: sellerAnnounces,
          buyerAddress,
          buyerRelayPoint
        });
        allRoutes.push(...sellerRoutes);
      } catch (error) {
        this.logger.warn(
          'Failed to calculate routes for seller',
          {
            sellerId,
            error: error instanceof Error ? error : new Error(String(error))
          }
        );
        // Continue avec les autres vendeurs
      }
    }

    if (allRoutes.length === 0) {
      throw new HttpException(
        'No delivery routes available',
        HttpStatus.NOT_FOUND
      );
    }

    // 7. Stocker les routes calculées
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // Expire après 1h

    const storedRoute = await this.calculatedRoutesRepository.create({
      sessionId,
      announceIds,
      buyerAddressId,
      buyerSelectedRelayPointId,
      routes: allRoutes,
      expiresAt
    });

    this.logger.info('Routes calculated and stored successfully', {
      calculatedRoutesId: storedRoute.id,
      routesCount: allRoutes.length,
      announceIds
    });

    return {
      calculatedRoutesId: storedRoute.id,
      routes: allRoutes,
      count: allRoutes.length
    };
  }

  /**
   * Calculate routes for a specific seller group
   */
  private async calculateRoutesForSeller(params: {
    sellerId: string;
    announces: any[];
    buyerAddress: any;
    buyerRelayPoint: any;
  }): Promise<DeliveryRoute[]> {
    const { sellerId, announces, buyerAddress, buyerRelayPoint } = params;

    // 1. Récupérer toutes les depositAddressId des annonces du vendeur
    const depositAddressIds = announces.map(a => a.depositAddressId).filter(Boolean);
    if (depositAddressIds.length === 0) {
      throw new HttpException(
        `No deposit addresses found for seller ${sellerId}`,
        HttpStatus.BAD_REQUEST
      );
    }

    // 2. Récupérer toutes les adresses de dépôt
    const depositAddresses = await Promise.all(
      depositAddressIds.map(id => this.addressRepository.findById(id))
    );
    const validDepositAddresses = depositAddresses.filter(addr => addr !== null);
    if (validDepositAddresses.length === 0) {
      throw new HttpException(
        `No valid deposit addresses found for seller ${sellerId}`,
        HttpStatus.NOT_FOUND
      );
    }

    // 3. Valider que toutes les adresses de dépôt sont dans la même ville
    const firstCity = validDepositAddresses[0].city.toLowerCase().trim();
    for (const addr of validDepositAddresses) {
      if (addr.city.toLowerCase().trim() !== firstCity) {
        throw new HttpException(
          `All deposit addresses for seller ${sellerId} must be in the same city`,
          HttpStatus.BAD_REQUEST
        );
      }
    }

    // 4. Collecter tous les preferredRelayPointIds uniques
    const preferredRelayPointIds = new Set<string>();
    for (const announce of announces) {
      if (announce.preferredRelayPointIds && Array.isArray(announce.preferredRelayPointIds)) {
        announce.preferredRelayPointIds.forEach((id: string) => preferredRelayPointIds.add(id));
      }
    }

    // 5. Sélectionner un point relais vendeur
    let selectedSellerRelayPoint: any;
    if (preferredRelayPointIds.size > 0) {
      // Utiliser les points préférés, calculer le centroïde
      const preferredRelayPoints = await Promise.all(
        Array.from(preferredRelayPointIds).map(id => this.relayPointRepository.findById(id))
      );
      const validPreferredRelayPoints = preferredRelayPoints.filter(rp => rp !== null);
      if (validPreferredRelayPoints.length > 0) {
        selectedSellerRelayPoint = this.calculateCentroidRelayPoint(validPreferredRelayPoints);
      }
    }

    // Si aucun point préféré ou invalide, calculer le centroïde des adresses de dépôt et chercher 5 points relais proches
    if (!selectedSellerRelayPoint) {
      const centroid = this.calculateCentroidFromAddresses(validDepositAddresses);
      const nearbyRelayPoints = await this.relayPointRepository.searchNearby({
        latitude: centroid.lat,
        longitude: centroid.lng,
        radiusKm: 10
      });
      if (nearbyRelayPoints.length > 0) {
        selectedSellerRelayPoint = this.calculateCentroidRelayPoint(nearbyRelayPoints.slice(0, 5));
      }
    }

    if (!selectedSellerRelayPoint) {
      throw new HttpException(
        `No seller relay point found for seller ${sellerId}`,
        HttpStatus.NOT_FOUND
      );
    }

    // 6. Calculer le poids total des annonces du vendeur
    const totalWeightGrams = announces.reduce((sum, a) => {
      return sum + (a.dimensions?.weightGrams || 0);
    }, 0);
    if (totalWeightGrams <= 0) {
      throw new HttpException(
        `Invalid total weight for seller ${sellerId}`,
        HttpStatus.BAD_REQUEST
      );
    }

    // 7. Déterminer inter/intra-city
    const sellerCity = selectedSellerRelayPoint.city.toLowerCase().trim();
    const buyerCity = buyerRelayPoint.city.toLowerCase().trim();
    const isIntraCity = sellerCity === buyerCity;

    // 8. Calculer les routes
    const routes: DeliveryRoute[] = [];

    if (isIntraCity) {
      // Route intra-city
        const route = await this.calculateIntraCityRoute({
          sellerId,
          sellerRelayPoint: selectedSellerRelayPoint,
          buyerRelayPoint,
          weightGrams: totalWeightGrams
        });
      route.routeId = uuidv4(); // Générer un UUID unique
      routes.push(route);
    } else {
      // Routes inter-city : calculer pour toutes les agences disponibles
      const agencyRoutes = await this.agencyPricingRepository.findAvailableRoutes({
        fromCity: selectedSellerRelayPoint.city,
        toRelayPointId: buyerRelayPoint.id,
        maxWeightGrams: totalWeightGrams
      });

      for (const agencyRoute of agencyRoutes) {
        try {
          const route = await this.calculateInterCityRoute({
            sellerId,
            sellerRelayPoint: selectedSellerRelayPoint,
            buyerRelayPoint,
            weightGrams: totalWeightGrams,
            agencyRoute
          });
          route.routeId = uuidv4(); // Générer un UUID unique
          routes.push(route);
        } catch (error) {
          this.logger.warn('Failed to calculate inter-city route for agency', {
            agencyId: agencyRoute.agencyId,
            error: error instanceof Error ? error : new Error(String(error))
          });
        }
      }
    }

    if (routes.length === 0) {
      throw new HttpException(
        `No routes available for seller ${sellerId}`,
        HttpStatus.NOT_FOUND
      );
    }

    // Ajouter sellerId à chaque route
    return routes.map(route => ({
      ...route,
      sellerId
    } as DeliveryRoute & { sellerId: string }));
  }

  /**
   * Calculate centroid from a list of addresses
   */
  private calculateCentroidFromAddresses(addresses: any[]): { lat: number; lng: number } {
    if (addresses.length === 0) {
      throw new Error('Cannot calculate centroid from empty address list');
    }

    let sumLat = 0;
    let sumLng = 0;

    for (const addr of addresses) {
      sumLat += Number(addr.latitude);
      sumLng += Number(addr.longitude);
    }

    return {
      lat: sumLat / addresses.length,
      lng: sumLng / addresses.length
    };
  }

  /**
   * Calculate centroid relay point from a list of relay points
   */
  private calculateCentroidRelayPoint(relayPoints: any[]): any {
    if (relayPoints.length === 0) {
      return null;
    }

    if (relayPoints.length === 1) {
      return relayPoints[0];
    }

    // Calculer le centroïde
    let sumLat = 0;
    let sumLng = 0;

    for (const rp of relayPoints) {
      sumLat += Number(rp.latitude);
      sumLng += Number(rp.longitude);
    }

    const centroidLat = sumLat / relayPoints.length;
    const centroidLng = sumLng / relayPoints.length;

    // Trouver le point relais le plus proche du centroïde
    let closestRelayPoint = relayPoints[0];
    let minDistance = this.haversineDistance(
      centroidLat,
      centroidLng,
      Number(closestRelayPoint.latitude),
      Number(closestRelayPoint.longitude)
    );

    for (const rp of relayPoints.slice(1)) {
      const distance = this.haversineDistance(
        centroidLat,
        centroidLng,
        Number(rp.latitude),
        Number(rp.longitude)
      );
      if (distance < minDistance) {
        minDistance = distance;
        closestRelayPoint = rp;
      }
    }

    return closestRelayPoint;
  }

  /**
   * Calculate Haversine distance between two points (in km)
   */
  private haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Get calculated routes by ID
   * Routes with orderId are protected from expiration (accessible even if expired)
   */
  async getCalculatedRoutes(calculatedRoutesId: string): Promise<GetCalculatedRoutesResponse> {
    const storedRoute = await this.calculatedRoutesRepository.findById(calculatedRoutesId);
    if (!storedRoute) {
      throw new HttpException(
        `Calculated routes ${calculatedRoutesId} not found`,
        HttpStatus.NOT_FOUND
      );
    }

    // ✅ Vérifier l'expiration SEULEMENT si la route n'est pas liée à une commande
    // Les routes avec orderId ne doivent JAMAIS expirer car elles sont nécessaires
    // pour initiateDelivery, recalcul de steps, et calcul de coût pour le vendeur
    const isExpired = new Date(storedRoute.expiresAt) < new Date();
    const hasOrderId = storedRoute.orderId !== null && storedRoute.orderId !== undefined;

    if (isExpired && !hasOrderId) {
      // Route expirée ET non liée à une commande → rejeter
      throw new HttpException(
        `Calculated routes ${calculatedRoutesId} has expired`,
        HttpStatus.GONE
      );
    }

    // ✅ Route expirée MAIS liée à une commande → autoriser l'accès
    // Route non expirée → autoriser l'accès
    return {
      routes: storedRoute.routes as DeliveryRoute[]
    };
  }

  /**
   * Calculate total logistics cost from stored routes
   * Logistics Service is the owner of this business logic
   */
  async calculateLogisticsCost(
    calculatedRoutesId: string,
    selectedRouteIds: Record<string, string>
  ): Promise<number> {
    // Récupérer les routes stockées
    const { routes } = await this.getCalculatedRoutes(calculatedRoutesId);

    // Valider que les selectedRouteIds correspondent aux routes stockées pour chaque vendeur
    const sellerIds = Object.keys(selectedRouteIds);
    if (sellerIds.length === 0) {
      throw new HttpException(
        'No routes selected',
        HttpStatus.BAD_REQUEST
      );
    }

    // Vérifier que chaque sellerId a une route correspondante
    const routesBySeller = new Map<string, DeliveryRoute>();
    for (const route of routes) {
      if (route.sellerId) {
        routesBySeller.set(route.sellerId, route);
      }
    }

    const selectedRoutes: DeliveryRoute[] = [];
    for (const sellerId of sellerIds) {
      const selectedRouteId = selectedRouteIds[sellerId];
      const route = routesBySeller.get(sellerId);

      if (!route) {
        throw new HttpException(
          `No route found for seller ${sellerId}`,
          HttpStatus.BAD_REQUEST
        );
      }

      // Valider que le routeId sélectionné correspond à une route du vendeur
      if (route.routeId !== selectedRouteId) {
        // Chercher la route avec le routeId correspondant
        const matchingRoute = routes.find(r => r.routeId === selectedRouteId && r.sellerId === sellerId);
        if (!matchingRoute) {
          throw new HttpException(
            `Route ${selectedRouteId} not found for seller ${sellerId}`,
            HttpStatus.BAD_REQUEST
          );
        }
        selectedRoutes.push(matchingRoute);
      } else {
        selectedRoutes.push(route);
      }
    }

    // Calculer le coût total : somme des buyerPriceFCFA des routes sélectionnées
    const totalLogisticsCost = selectedRoutes.reduce((sum, route) => {
      return sum + route.buyerPriceFCFA;
    }, 0);

    this.logger.info('Logistics cost calculated', {
      calculatedRoutesId,
      selectedRouteIds,
      totalLogisticsCost,
      routesCount: selectedRoutes.length
    });

    return totalLogisticsCost;
  }


  /**
   * Calculate INTRA-CITY route (same city)
   */
  private async calculateIntraCityRoute(params: {
    sellerId: string;
    sellerRelayPoint: any;
    buyerRelayPoint: any;
    weightGrams: number;
  }): Promise<DeliveryRoute> {
    const { sellerId, sellerRelayPoint, buyerRelayPoint, weightGrams } = params;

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

    const pricePerKm = await this.pricingTiersService.getPricePerKmForWeight(weightGrams);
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
      routeId: `intra-${params.sellerRelayPoint.id}`,
      sellerId: params.sellerId,
      steps,
      weightGrams,
      buyerPriceFCFA,
      sellerPriceFCFA,
      estimatedDays: 1
    };
  }

  /**
   * Calculate INTER-CITY route (different cities)
   */
  private async calculateInterCityRoute(params: {
    sellerId: string;
    sellerRelayPoint: any;
    buyerRelayPoint: any;
    weightGrams: number;
    agencyRoute: any;
  }): Promise<DeliveryRoute> {
    const { sellerId, sellerRelayPoint, buyerRelayPoint, weightGrams, agencyRoute } = params;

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

      const pricePerKm = await this.pricingTiersService.getPricePerKmForWeight(weightGrams);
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
    const agencyPrice = Math.round(agencyRoute.pricePerGramFCFA * weightGrams);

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
      pricePerGram: agencyRoute.pricePerGramFCFA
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

    return {
      routeId: `${params.agencyRoute.agencyId}-${params.sellerRelayPoint.id}`,
      sellerId: params.sellerId,
      steps,
      weightGrams,
      buyerPriceFCFA,
      sellerPriceFCFA,
      estimatedDays: params.agencyRoute.estimatedDays || 2
    };
  }

  /**
   * Recalculate route steps when seller changes initial relay point
   * IMPORTANT: Keeps original prices (buyerPriceFCFA, sellerPriceFCFA) unchanged
   * Only recalculates the steps structure
   */
  async recalculateRouteSteps(params: {
    originalRoute: DeliveryRoute;
    newInitialRelayPointId: string;
    buyerRelayPoint: any;
  }): Promise<DeliveryStep[]> {
    const { originalRoute, newInitialRelayPointId, buyerRelayPoint } = params;

    // Récupérer le nouveau point relais initial
    const newInitialRelayPoint = await this.relayPointRepository.findById(newInitialRelayPointId);
    if (!newInitialRelayPoint) {
      throw new HttpException(
        `New initial relay point ${newInitialRelayPointId} not found`,
        HttpStatus.NOT_FOUND
      );
    }

    // Récupérer le point relais original (première étape)
    const originalFirstStep = originalRoute.steps[0];
    const originalInitialRelayPointId = originalFirstStep.relayPoint?.id;

    // Si le point relais n'a pas changé, retourner les steps originaux
    if (originalInitialRelayPointId === newInitialRelayPointId) {
      return originalRoute.steps;
    }

    const newSteps: DeliveryStep[] = [];
    const sellerCity = newInitialRelayPoint.city.toLowerCase().trim();
    const buyerCity = buyerRelayPoint.city.toLowerCase().trim();
    const isIntraCity = sellerCity === buyerCity;

    // Step 1: SELLER_DEPOSIT au nouveau point
    newSteps.push({
      step: 1,
      type: 'SELLER_DEPOSIT',
      description: newInitialRelayPoint.name.includes('Agence') || newInitialRelayPoint.name.includes('agence')
        ? "Vendeur dépose à l'agence"
        : "Vendeur dépose au point relais",
      relayPoint: {
        id: newInitialRelayPoint.id,
        name: newInitialRelayPoint.name,
        address: newInitialRelayPoint.address,
        city: newInitialRelayPoint.city
      },
      stepPriceFCFA: 0,
      paidBy: 'FREE'
    });

    if (isIntraCity) {
      // Route intra-city : Step 2 = transfert vers point relais acheteur
      const distanceResult = await this.distanceService.calculateDistance(
        Number(newInitialRelayPoint.latitude),
        Number(newInitialRelayPoint.longitude),
        Number(buyerRelayPoint.latitude),
        Number(buyerRelayPoint.longitude)
      );

      const pricePerKm = await this.pricingTiersService.getPricePerKmForWeight(originalRoute.weightGrams);
      const transferPrice = Math.round(distanceResult.distanceKm * pricePerKm);

      newSteps.push({
        step: 2,
        type: 'INTRA_CITY_TRANSFER',
        description: `Transport dans ${newInitialRelayPoint.city}`,
        from: {
          id: newInitialRelayPoint.id,
          name: newInitialRelayPoint.name,
          city: newInitialRelayPoint.city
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

      // Step 3: BUYER_PICKUP
      newSteps.push({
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
    } else {
      // Route inter-city : trouver l'agence de départ
      // Chercher dans les steps originaux pour trouver l'agence
      const agencyStep = originalRoute.steps.find(s => s.type === 'INTER_CITY_TRANSPORT');
      if (!agencyStep || !agencyStep.from) {
        throw new HttpException(
          'Cannot find agency information in original route',
          HttpStatus.BAD_REQUEST
        );
      }

      const agencyFromRelayPointId = agencyStep.from.id;
      const agencyFromRelayPoint = await this.relayPointRepository.findById(agencyFromRelayPointId);
      if (!agencyFromRelayPoint) {
        throw new HttpException(
          'Agency departure relay point not found',
          HttpStatus.NOT_FOUND
        );
      }

      // Si le nouveau point = agence, pas de transfert
      if (newInitialRelayPoint.id !== agencyFromRelayPoint.id) {
        // Step 2: Transfert vers agence (payé par SELLER)
        const transferDistance = await this.distanceService.calculateDistance(
          Number(newInitialRelayPoint.latitude),
          Number(newInitialRelayPoint.longitude),
          Number(agencyFromRelayPoint.latitude),
          Number(agencyFromRelayPoint.longitude)
        );

        const pricePerKm = await this.pricingTiersService.getPricePerKmForWeight(originalRoute.weightGrams);
        const transferPrice = Math.round(transferDistance.distanceKm * pricePerKm);

        newSteps.push({
          step: 2,
          type: 'INTRA_CITY_TRANSFER',
          description: "Transfert vers agence " + agencyFromRelayPoint.name,
          from: {
            id: newInitialRelayPoint.id,
            name: newInitialRelayPoint.name,
            city: newInitialRelayPoint.city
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
      }

      // Step INTER_CITY_TRANSPORT (copier depuis l'original)
      const interCityStepIndex = newSteps.length + 1;
      newSteps.push({
        step: interCityStepIndex,
        type: 'INTER_CITY_TRANSPORT',
        description: agencyStep.description || 'Transport inter-ville',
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
        stepPriceFCFA: agencyStep.stepPriceFCFA,
        paidBy: 'BUYER',
        pricePerGram: agencyStep.pricePerGram
      });

      // Step final: BUYER_PICKUP
      newSteps.push({
        step: newSteps.length + 1,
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
    }

    return newSteps;
  }

  /**
   * Update route steps in stored calculated routes
   * Used when seller changes initial relay point
   */
  async updateRouteSteps(
    calculatedRoutesId: string,
    routeId: string,
    newSteps: DeliveryStep[]
  ): Promise<void> {
    const updated = await this.calculatedRoutesRepository.updateRouteSteps(
      calculatedRoutesId,
      routeId,
      newSteps
    );

    if (!updated) {
      throw new HttpException(
        `Failed to update route steps for route ${routeId} in calculated routes ${calculatedRoutesId}`,
        HttpStatus.BAD_REQUEST
      );
    }

    this.logger.info('Route steps updated successfully', {
      calculatedRoutesId,
      routeId,
      stepsCount: newSteps.length
    });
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
