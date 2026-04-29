import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { buildSymmetricRouteKey, PricingDefaultTier, PricingResolveManyRequest, PricingResolveResult, PricingRevisionDetail, PricingRevisionRef, RelayPointPricingRules, TransporterPricingRules, AgencyRoutePricingRules } from '@lebonplan/shared-pricing';
import { DistanceService } from './distance.service';
import { AgencyRepository } from '../repositories/agency.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { CalculatedRoutesRepository } from '../repositories/calculated-routes.repository';
import { AddressRepository } from '../repositories/address.repository';
import { AnnounceService } from '../application/ports/announce.service';
import { ANNOUNCE_SERVICE } from '../modules/shared.module';
import { PricingHttpService } from '../infrastructure/services/pricing.http.service';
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
  priceFcfa: number;
  paidBy: PaidBy;
  distanceKm?: number;
  distanceText?: string;
  pricePerKm?: number;
  pricingRefs?: PricingRevisionRef[];
}

export interface DeliveryRoute {
  routeId: string;
  sellerId: string; // Obligatoire - toujours présent dans les routes stockées
  depositCity: string; // ex: "cm:douala" — ville de dépôt normalisée avec country prefix
  steps: DeliveryStep[];
  weightGrams: number;
  buyerPriceFCFA: number;
  sellerPriceFCFA: number;
  estimatedDays: number;
}

export interface SelectedRoute {
  sellerId: string;
  depositCity: string; // identifie le groupe vendeur+ville pour les commandes multi-dépôts
  routeId: string;
}

const DEFAULT_COUNTRY_CODE = (process.env.LOGISTICS_ROUTE_COUNTRY_CODE || 'CM').toLowerCase();

interface PricingContextFamily<T> {
  rules: T;
  ref: PricingRevisionRef;
}

interface LogisticsPricingContext {
  declaredValue: number;
  categoryId: string | null;
  routeKey: string;
  transporter: PricingContextFamily<TransporterPricingRules>;
  relayPoint: PricingContextFamily<RelayPointPricingRules>;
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
    private readonly pricingHttpService: PricingHttpService,
    private readonly agencyRepository: AgencyRepository,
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
    if (!['approved', 'exempt'].includes(buyerRelayPoint.kycStatus)) {
      throw new HttpException(
        `Buyer relay point ${buyerSelectedRelayPointId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }
    if (buyerRelayPoint.kycStatus === 'exempt') {
      const buyerRelayAgencyId = await this.agencyRepository.findAgencyByRelayPointId(buyerSelectedRelayPointId);
      const buyerRelayAgency = buyerRelayAgencyId
        ? await this.agencyRepository.findById(buyerRelayAgencyId)
        : null;
      const isBuyerRelayOperational =
        buyerRelayAgency?.isActive &&
        ['approved', 'exempt'].includes(buyerRelayAgency.kycStatus);
      if (!isBuyerRelayOperational) {
        throw new HttpException(
          `Buyer relay point ${buyerSelectedRelayPointId} not found`,
          HttpStatus.NOT_FOUND,
        );
      }
    }

    // 4. Récupérer toutes les annonces
    const announces = await this.announceService.getMultipleAnnounces(announceIds);
    if (announces.length !== announceIds.length) {
      throw new HttpException(
        'Some announcements not found',
        HttpStatus.NOT_FOUND
      );
    }

    const allDepositAddressIds = Array.from(
      new Set(announces.map((announce) => announce.depositAddressId).filter(Boolean))
    );
    const allDepositAddresses = await Promise.all(
      allDepositAddressIds.map((id) => this.addressRepository.findById(id))
    );
    const depositAddressMap = new Map(
      allDepositAddresses
        .filter((address): address is NonNullable<typeof address> => address !== null)
        .map((address) => [address.id, address])
    );

    // 5. Grouper les annonces par vendeur + dépôt physique
    const announcesBySellerDeposit = new Map<string, { sellerId: string; depositCity: string; announces: typeof announces }>();
    for (const announce of announces) {
      if (!announce.depositAddressId) {
        throw new HttpException(
          `Announcement ${announce.id} has no depositAddressId`,
          HttpStatus.BAD_REQUEST
        );
      }

      const depositAddress = depositAddressMap.get(announce.depositAddressId);
      if (!depositAddress) {
        throw new HttpException(
          `Deposit address ${announce.depositAddressId} not found`,
          HttpStatus.NOT_FOUND
        );
      }

      const normalizedCity = depositAddress.city.toLowerCase().trim();
      const depositCity = `${DEFAULT_COUNTRY_CODE}:${normalizedCity}`; // ex: "cm:douala"
      const groupKey = `${announce.sellerId}::${announce.depositAddressId}::${normalizedCity}`;

      if (!announcesBySellerDeposit.has(groupKey)) {
        announcesBySellerDeposit.set(groupKey, {
          sellerId: announce.sellerId,
          depositCity,
          announces: [],
        });
      }

      announcesBySellerDeposit.get(groupKey)!.announces.push(announce);
    }

    // 6. Calculer les routes pour chaque groupe de vendeur
    const allRoutes: DeliveryRoute[] = [];

    for (const [, group] of announcesBySellerDeposit) {
      try {
        const sellerRoutes = await this.calculateRoutesForSeller({
          sellerId: group.sellerId,
          announces: group.announces,
          buyerAddress,
          buyerRelayPoint
        });
        // Injecter depositCity sur chaque route du groupe
        allRoutes.push(...sellerRoutes.map(route => ({ ...route, depositCity: group.depositCity })));
      } catch (error) {
        this.logger.warn(
          'Failed to calculate routes for seller',
          {
            sellerId: group.sellerId,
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

    // 3. Collecter tous les preferredRelayPointIds uniques
    const preferredRelayPointIds = new Set<string>();
    for (const announce of announces) {
      if (announce.preferredRelayPointIds && Array.isArray(announce.preferredRelayPointIds)) {
        announce.preferredRelayPointIds.forEach((id: string) => preferredRelayPointIds.add(id));
      }
    }

    // 4. Construire la liste de candidats sellerRelayPoint (un par preferredRelayPointId, pas de centroïde)
    const candidateSellerRelayPoints: any[] = [];

    if (preferredRelayPointIds.size > 0) {
      const preferredRelayPoints = await Promise.all(
        Array.from(preferredRelayPointIds).map(id => this.relayPointRepository.findById(id))
      );
      const operationalPreferredRelayPoints = await Promise.all(
        preferredRelayPoints
          .filter((relayPoint): relayPoint is NonNullable<typeof relayPoint> => relayPoint !== null)
          .map(async (relayPoint) => {
            if (!['approved', 'exempt'].includes(relayPoint.kycStatus)) {
              return null;
            }
            if (relayPoint.kycStatus === 'approved') {
              return relayPoint;
            }

            const agencyId = await this.agencyRepository.findAgencyByRelayPointId(relayPoint.id);
            const agency = agencyId ? await this.agencyRepository.findById(agencyId) : null;
            return agency?.isActive && ['approved', 'exempt'].includes(agency.kycStatus)
              ? relayPoint
              : null;
          }),
      );
      candidateSellerRelayPoints.push(
        ...operationalPreferredRelayPoints.filter(
          (relayPoint): relayPoint is NonNullable<typeof relayPoint> => relayPoint !== null,
        ),
      );
    }

    // Fallback : 1 groupe = 1 dépôt physique cohérent, nearby direct sur ce dépôt
    if (candidateSellerRelayPoints.length === 0) {
      const depositAddress = validDepositAddresses[0];
      const nearbyRelayPoints = await this.relayPointRepository.searchNearby({
        latitude: Number(depositAddress.latitude),
        longitude: Number(depositAddress.longitude),
        radiusKm: 10
      });
      candidateSellerRelayPoints.push(...nearbyRelayPoints.slice(0, 5));
    }

    if (candidateSellerRelayPoints.length === 0) {
      throw new HttpException(
        `No seller relay point found for seller ${sellerId}`,
        HttpStatus.NOT_FOUND
      );
    }

    // Dédupliquer par id
    const uniqueCandidates = Array.from(
      new Map(candidateSellerRelayPoints.map(rp => [rp.id, rp])).values()
    );

    // 5. Déclarer la valeur métier des annonces (commune à tous les candidats)
    const declaredValue = announces.reduce((sum, a) => sum + (a.price ?? 0), 0);
    const totalWeightGrams = announces.reduce((sum, a) => sum + (a.dimensions?.weightGrams || 0), 0);
    if (declaredValue <= 0) {
      throw new HttpException(
        `Declared value must be positive for seller ${sellerId}`,
        HttpStatus.BAD_REQUEST
      );
    }
    const categoryId = announces[0]?.categoryId ?? null;

    // 6. Calculer les routes pour chaque candidat sellerRelayPoint
    const routes: DeliveryRoute[] = [];

    for (const sellerRelayPoint of uniqueCandidates) {
      try {
        const routeKey = this.buildRouteKey(sellerRelayPoint.city, buyerRelayPoint.city);
        const pricingContext = await this.resolvePricingForRoute(declaredValue, categoryId, routeKey);

        const isIntraCity = sellerRelayPoint.city.toLowerCase().trim() === buyerRelayPoint.city.toLowerCase().trim();

        if (isIntraCity) {
          const route = await this.calculateIntraCityRoute({
            sellerId,
            sellerRelayPoint,
            buyerRelayPoint,
            pricingContext,
            weightGrams: totalWeightGrams
          });
          route.routeId = uuidv4();
          routes.push(route);
        } else {
          const agencyCandidates = await this.findAgencyCandidatesForRoute(
            sellerRelayPoint.city,
            buyerRelayPoint.city,
          );
          const agencyPricings = await this.resolveAgencyPricingForCandidates(
            routeKey,
            agencyCandidates.map((candidate) => candidate.agencyId),
          );

          for (const agencyCandidate of agencyCandidates) {
            try {
              const agencyPricing = agencyPricings.get(agencyCandidate.agencyId);
              if (!agencyPricing) {
                continue;
              }

              const route = await this.calculateInterCityRoute({
                sellerId,
                sellerRelayPoint,
                buyerRelayPoint,
                pricingContext,
                weightGrams: totalWeightGrams,
                agencyId: agencyCandidate.agencyId,
                agencyFromRelayPoint: agencyCandidate.fromRelayPoint,
                agencyToRelayPoint: agencyCandidate.toRelayPoint,
                agencyPricing,
              });
              route.routeId = uuidv4();
              routes.push(route);
            } catch (error) {
              this.logger.warn('Failed to calculate inter-city route for agency', {
                agencyId: agencyCandidate.agencyId,
                sellerRelayPointId: sellerRelayPoint.id,
                error: error instanceof Error ? error : new Error(String(error))
              });
            }
          }
        }
      } catch (error) {
        this.logger.warn('Failed to calculate routes for seller relay point', {
          sellerId,
          sellerRelayPointId: sellerRelayPoint.id,
          error: error instanceof Error ? error : new Error(String(error))
        });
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
    }));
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

  private buildRouteKey(sellerCity: string, buyerCity: string): string {
    return buildSymmetricRouteKey(
      { countryCode: DEFAULT_COUNTRY_CODE, cityNameInEnglish: sellerCity },
      { countryCode: DEFAULT_COUNTRY_CODE, cityNameInEnglish: buyerCity },
    );
  }

  private selectTierValue<
    Field extends string,
  >(
    tiers: Array<{
      default: PricingDefaultTier & Record<Field, number>;
      byCategory: Array<{ categoryId: string } & Record<Field, number>>;
    }>,
    declaredValue: number,
    categoryId: string | null,
    fieldKey: Field,
  ): number {
    const matchingTier = tiers.find((tier) => {
      const min = tier.default.minValueFcfa;
      const max = tier.default.maxValueFcfa;
      return declaredValue >= min && (max === null || declaredValue < max);
    });

    if (!matchingTier) {
      throw new HttpException(
        `No pricing tier matches declared value ${declaredValue}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const override = categoryId
      ? matchingTier.byCategory.find((entry) => entry.categoryId === categoryId)
      : undefined;

    return override ? override[fieldKey] : matchingTier.default[fieldKey];
  }

  private toPricingRef(revision: PricingRevisionDetail): PricingRevisionRef {
    return {
      family: revision.family,
      revisionId: revision.id,
      scopeType: revision.scopeType,
      scopeId: revision.scopeId,
    };
  }

  private async resolvePricingForRoute(
    declaredValue: number,
    categoryId: string | null,
    routeKey: string,
  ): Promise<LogisticsPricingContext> {
    const request: PricingResolveManyRequest = {
      queries: [
        {
          key: 'transporter',
          family: 'TRANSPORTER_PRICING',
          mode: 'ACTIVE',
          scopeType: 'GLOBAL',
          scopeId: null,
        },
        {
          key: 'relay',
          family: 'RELAY_POINT_PRICING',
          mode: 'ACTIVE',
          scopeType: 'GLOBAL',
          scopeId: null,
        },
      ],
    };

    const response = await this.pricingHttpService.resolveMany(request);
    const transporterResult = response.results['transporter'] as PricingResolveResult | undefined;
    const relayResult = response.results['relay'] as PricingResolveResult | undefined;

    if (!transporterResult?.found || !transporterResult.revision) {
      throw new HttpException('Missing TRANSPORTER_PRICING', HttpStatus.SERVICE_UNAVAILABLE);
    }

    if (!relayResult?.found || !relayResult.revision) {
      throw new HttpException('Missing RELAY_POINT_PRICING', HttpStatus.SERVICE_UNAVAILABLE);
    }

    return {
      declaredValue,
      categoryId,
      routeKey,
      transporter: {
        rules: transporterResult.revision.rules as TransporterPricingRules,
        ref: this.toPricingRef(transporterResult.revision),
      },
      relayPoint: {
        rules: relayResult.revision.rules as RelayPointPricingRules,
        ref: this.toPricingRef(relayResult.revision),
      },
    };
  }

  private async findAgencyCandidatesForRoute(fromCity: string, toCity: string): Promise<Array<{
    agencyId: string;
    fromRelayPoint: any;
    toRelayPoint: any;
  }>> {
    const [fromCityRelayPoints, toCityRelayPoints] = await Promise.all([
      this.agencyRepository.findActiveAgencyRelayPointsByCity(fromCity),
      this.agencyRepository.findActiveAgencyRelayPointsByCity(toCity),
    ]);

    const fromByAgency = new Map<string, any[]>();
    for (const item of fromCityRelayPoints) {
      const items = fromByAgency.get(item.agencyId) ?? [];
      items.push(item.relayPoint);
      fromByAgency.set(item.agencyId, items);
    }

    const toByAgency = new Map<string, any[]>();
    for (const item of toCityRelayPoints) {
      const items = toByAgency.get(item.agencyId) ?? [];
      items.push(item.relayPoint);
      toByAgency.set(item.agencyId, items);
    }

    const candidates: Array<{ agencyId: string; fromRelayPoint: any; toRelayPoint: any }> = [];

    for (const [agencyId, fromRelayPoints] of fromByAgency.entries()) {
      const toRelayPoints = toByAgency.get(agencyId);
      if (!toRelayPoints?.length) {
        continue;
      }

      for (const fromRelayPoint of fromRelayPoints) {
        for (const toRelayPoint of toRelayPoints) {
          candidates.push({ agencyId, fromRelayPoint, toRelayPoint });
        }
      }
    }

    return candidates;
  }

  private async resolveAgencyPricingForCandidates(
    routeKey: string,
    agencyIds: string[],
  ): Promise<Map<string, PricingContextFamily<AgencyRoutePricingRules>>> {
    if (agencyIds.length === 0) {
      return new Map();
    }

    const uniqueAgencyIds = Array.from(new Set(agencyIds));
    const response = await this.pricingHttpService.findAgencyRoutePricings({
      routeKey,
      agencyIds: uniqueAgencyIds,
    });

    const result = new Map<string, PricingContextFamily<AgencyRoutePricingRules>>();

    for (const revision of response) {
      if (!revision.scopeId) {
        continue;
      }

      const agencyRules = revision.rules as AgencyRoutePricingRules;
      const matchedRoute = this.selectAgencyRouteDefinition(agencyRules, routeKey);
      if (!matchedRoute) {
        continue;
      }

      result.set(revision.scopeId, {
        rules: {
          ...agencyRules,
          routes: [matchedRoute],
        },
        ref: this.toPricingRef(revision),
      });
    }

    return result;
  }

  private selectAgencyRouteDefinition(
    agencyPricing: AgencyRoutePricingRules,
    routeKey: string,
  ): AgencyRoutePricingRules['routes'][number] | null {
    return agencyPricing.routes.find((route) => route.routeKey === routeKey) ?? null;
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
    selectedRoutes: SelectedRoute[]
  ): Promise<number> {
    // Récupérer les routes stockées
    const { routes } = await this.getCalculatedRoutes(calculatedRoutesId);

    // Valider que les sélections correspondent aux routes stockées pour chaque vendeur
    if (selectedRoutes.length === 0) {
      throw new HttpException(
        'No routes selected',
        HttpStatus.BAD_REQUEST
      );
    }

    const resolvedRoutes: DeliveryRoute[] = [];
    for (const selection of selectedRoutes) {
      const matchingRoute = routes.find(
        (route) => route.routeId === selection.routeId && route.sellerId === selection.sellerId
      );

      if (!matchingRoute) {
        throw new HttpException(
          `Route ${selection.routeId} not found for seller ${selection.sellerId}`,
          HttpStatus.BAD_REQUEST
        );
      }

      resolvedRoutes.push(matchingRoute);
    }

    // Calculer le coût total : somme des buyerPriceFCFA des routes sélectionnées
    const totalLogisticsCost = resolvedRoutes.reduce((sum, route) => {
      return sum + route.buyerPriceFCFA;
    }, 0);

    this.logger.info('Logistics cost calculated', {
      calculatedRoutesId,
      selectedRoutes,
      totalLogisticsCost,
      routesCount: resolvedRoutes.length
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
    pricingContext: LogisticsPricingContext;
    weightGrams: number;
  }): Promise<DeliveryRoute> {
    const { sellerId, sellerRelayPoint, buyerRelayPoint, pricingContext, weightGrams } = params;

    const steps: DeliveryStep[] = [];

    const transporterRate = this.selectTierValue(
      pricingContext.transporter.rules.tiers,
      pricingContext.declaredValue,
      pricingContext.categoryId,
      'pricePerKmFcfa',
    );

    const distanceResult = await this.distanceService.calculateDistance(
      Number(sellerRelayPoint.latitude),
      Number(sellerRelayPoint.longitude),
      Number(buyerRelayPoint.latitude),
      Number(buyerRelayPoint.longitude),
    );

    const transferPrice = Math.round(distanceResult.distanceKm * transporterRate);

    steps.push({
      step: 1,
      type: 'SELLER_DEPOSIT',
      description: 'Vendeur dépose au point relais',
      relayPoint: {
        id: sellerRelayPoint.id,
        name: sellerRelayPoint.name,
        address: sellerRelayPoint.address,
        city: sellerRelayPoint.city,
      },
      priceFcfa: 0,
      paidBy: 'FREE',
      pricingRefs: [],
    });

    steps.push({
      step: 2,
      type: 'INTRA_CITY_TRANSFER',
      description: `Transport dans ${sellerRelayPoint.city}`,
      from: {
        id: sellerRelayPoint.id,
        name: sellerRelayPoint.name,
        city: sellerRelayPoint.city,
      },
      to: {
        id: buyerRelayPoint.id,
        name: buyerRelayPoint.name,
        city: buyerRelayPoint.city,
      },
      priceFcfa: transferPrice,
      paidBy: 'BUYER',
      distanceKm: distanceResult.distanceKm,
      distanceText: distanceResult.distanceText,
      pricePerKm: transporterRate,
      pricingRefs: [pricingContext.transporter.ref],
    });

    steps.push({
      step: 3,
      type: 'BUYER_PICKUP',
      description: 'Acheteur récupère le colis',
      relayPoint: {
        id: buyerRelayPoint.id,
        name: buyerRelayPoint.name,
        address: buyerRelayPoint.address,
        city: buyerRelayPoint.city,
      },
      priceFcfa: 0,
      paidBy: 'FREE',
      pricingRefs: [],
    });

    return {
      routeId: `intra-${params.sellerRelayPoint.id}-${uuidv4()}`,
      sellerId,
      depositCity: `${DEFAULT_COUNTRY_CODE}:${sellerRelayPoint.city.toLowerCase().trim()}`,
      steps,
      weightGrams,
      buyerPriceFCFA: transferPrice,
      sellerPriceFCFA: 0,
      estimatedDays: 1,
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
    pricingContext: LogisticsPricingContext;
    agencyId: string;
    agencyFromRelayPoint: any;
    agencyToRelayPoint: any;
    agencyPricing: PricingContextFamily<AgencyRoutePricingRules>;
  }): Promise<DeliveryRoute> {
    const { sellerId, sellerRelayPoint, buyerRelayPoint, weightGrams, pricingContext, agencyId, agencyFromRelayPoint, agencyToRelayPoint, agencyPricing } = params;

    const steps: DeliveryStep[] = [];
    let sellerPriceFCFA = 0;
    let currentStepNumber = 1;

    steps.push({
      step: currentStepNumber,
      type: 'SELLER_DEPOSIT',
      description: sellerRelayPoint.id === agencyFromRelayPoint.id
        ? "Vendeur dépose à l'agence"
        : "Vendeur dépose au point relais",
      relayPoint: {
        id: sellerRelayPoint.id,
        name: sellerRelayPoint.name,
        address: sellerRelayPoint.address,
        city: sellerRelayPoint.city,
      },
      priceFcfa: 0,
      paidBy: 'FREE',
      pricingRefs: [],
    });

    currentStepNumber++;

    if (sellerRelayPoint.id !== agencyFromRelayPoint.id) {
      const transferDistance = await this.distanceService.calculateDistance(
        Number(sellerRelayPoint.latitude),
        Number(sellerRelayPoint.longitude),
        Number(agencyFromRelayPoint.latitude),
        Number(agencyFromRelayPoint.longitude),
      );

      const transporterRate = this.selectTierValue(
        pricingContext.transporter.rules.tiers,
        pricingContext.declaredValue,
        pricingContext.categoryId,
        'pricePerKmFcfa',
      );

      const transferPrice = Math.round(transferDistance.distanceKm * transporterRate);
      sellerPriceFCFA += transferPrice;

      steps.push({
        step: currentStepNumber,
        type: 'INTRA_CITY_TRANSFER',
        description: "Transfert vers agence " + agencyFromRelayPoint.name,
        from: {
          id: sellerRelayPoint.id,
          name: sellerRelayPoint.name,
          city: sellerRelayPoint.city,
        },
        to: {
          id: agencyFromRelayPoint.id,
          name: agencyFromRelayPoint.name,
          city: agencyFromRelayPoint.city,
        },
        priceFcfa: transferPrice,
        paidBy: 'SELLER',
        distanceKm: transferDistance.distanceKm,
        distanceText: transferDistance.distanceText,
        pricePerKm: transporterRate,
        pricingRefs: [pricingContext.transporter.ref],
      });

      currentStepNumber++;
    }

    const agencyRoute = agencyPricing.rules.routes[0];
    if (!agencyRoute) {
      throw new HttpException('Agency pricing definition lacks route tiers', HttpStatus.SERVICE_UNAVAILABLE);
    }
    const agency = await this.agencyRepository.findById(agencyId);

    const agencyPercent = this.selectTierValue(
      agencyRoute.tiers,
      pricingContext.declaredValue,
      pricingContext.categoryId,
      'agencyPercent',
    );
    const agencyPrice = Math.round(pricingContext.declaredValue * (agencyPercent / 100));

    steps.push({
      step: currentStepNumber,
      type: 'INTER_CITY_TRANSPORT',
      description: `Transport inter-ville`,
      from: {
        id: agencyFromRelayPoint.id,
        name: agencyFromRelayPoint.name,
        city: agencyFromRelayPoint.city,
      },
      to: {
        id: agencyToRelayPoint.id,
        name: agencyToRelayPoint.name,
        city: agencyToRelayPoint.city,
      },
      priceFcfa: agencyPrice,
      paidBy: 'BUYER',
      pricingRefs: [
        agencyPricing.ref,
        {
          family: 'AGENCY_ROUTE_PRICING',
          revisionId: agencyPricing.ref.revisionId,
          scopeType: 'AGENCY',
          scopeId: agencyId,
          _transportResolution: 'AGENCY_ASSIGNMENT',
          _agencyId: agencyId,
          _agencyName: agency?.name ?? null,
        } as any,
      ],
    });

    currentStepNumber++;

    if (agencyToRelayPoint.id !== buyerRelayPoint.id) {
      const destinationRelayPercent = this.selectTierValue(
        pricingContext.relayPoint.rules.tiers,
        pricingContext.declaredValue,
        pricingContext.categoryId,
        'relayPercent',
      );
      const destinationRelayPrice = Math.round(
        pricingContext.declaredValue * (destinationRelayPercent / 100),
      );

      sellerPriceFCFA += destinationRelayPrice;

      steps.push({
        step: currentStepNumber,
        type: 'INTRA_CITY_TRANSFER',
        description: `Transfert vers point relais final`,
        from: {
          id: agencyToRelayPoint.id,
          name: agencyToRelayPoint.name,
          city: agencyToRelayPoint.city,
        },
        to: {
          id: buyerRelayPoint.id,
          name: buyerRelayPoint.name,
          city: buyerRelayPoint.city,
        },
        priceFcfa: destinationRelayPrice,
        paidBy: 'SELLER',
        pricingRefs: [pricingContext.relayPoint.ref],
      });

      currentStepNumber++;
    }

    steps.push({
      step: currentStepNumber,
      type: 'BUYER_PICKUP',
      description: 'Acheteur récupère le colis',
      relayPoint: {
        id: buyerRelayPoint.id,
        name: buyerRelayPoint.name,
        address: buyerRelayPoint.address,
        city: buyerRelayPoint.city,
      },
      priceFcfa: 0,
      paidBy: 'FREE',
      pricingRefs: [],
    });

    return {
      routeId: `${agencyId}-${agencyFromRelayPoint.id}-${agencyToRelayPoint.id}-${uuidv4()}`,
      sellerId,
      depositCity: `${DEFAULT_COUNTRY_CODE}:${sellerRelayPoint.city.toLowerCase().trim()}`,
      steps,
      weightGrams,
      buyerPriceFCFA: agencyPrice,
      sellerPriceFCFA: sellerPriceFCFA,
      estimatedDays: 2,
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
      if (!['approved', 'exempt'].includes(transporter.kycStatus)) {
        return null;
      }
      if (transporter.kycStatus === 'exempt') {
        const agencyId = await this.agencyRepository.findAgencyByTransporterId(transporterId);
        const agency = agencyId ? await this.agencyRepository.findById(agencyId) : null;
        const isOperational = agency?.isActive && ['approved', 'exempt'].includes(agency.kycStatus);
        if (!isOperational) {
          return null;
        }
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
