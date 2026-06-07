import { Injectable, Inject, Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { PackageService } from '../services/package.service';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_EVENTS, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
import { AnnounceService } from '../application/ports/announce.service';
import { ANNOUNCE_SERVICE } from '../modules/shared.module';
import { CalculatedRoutesRepository } from '../repositories/calculated-routes.repository';
import { DeliveryRoute, SelectedRoute } from '../services/delivery-pricing.service';

export interface PaymentCompletedEvent {
  orderId: string;
  buyerId: string;
  fulfillmentMode?: 'MANUAL' | 'LOGISTICS';
  relayPointId: string;
  calculatedRoutesId: string;
  selectedRoutes: string;
  paymentId: string;
  amount: number;
  status: string;
  escrowsCreated: Array<{
    escrowId: string;
    sellerId: string;
    amount: number;
    amountInFCFA: number;
  }>;
  uniqueSellers: string[];
  announceIdsBySeller: Record<string, string[]>;
  confirmedAt: Date;
}

// Un groupe (sellerId, depositCity) = 1 package physique à créer
interface RouteGroup {
  sellerId: string;
  depositCity: string;
  route: DeliveryRoute | null;
}

@Controller()
export class OrderPaymentCompletedConsumer {
  constructor(
    private readonly packageService: PackageService,
    private readonly logger: LoggerService,
    @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
    private readonly calculatedRoutesRepository: CalculatedRoutesRepository
  ) { }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].PAYMENT_COMPLETED)
  async handlePaymentCompleted(@Payload() event: PaymentCompletedEvent) {
    const payload = unwrapKafkaPayload(event);

    // Les commandes en remise en main propre (MANUAL) ne génèrent aucun colis
    // logistique. L'événement est tout de même émis par escrow (pour le SSE
    // `order.updated` côté acheteur), mais ici on l'ignore.
    if (payload.fulfillmentMode === 'MANUAL') {
      this.logger.info('Skipping logistics package creation for manual fulfillment order', {
        orderId: payload.orderId,
      });
      return;
    }

    this.logger.info('Received payment completed event', {
      orderId: payload.orderId,
      calculatedRoutesId: payload.calculatedRoutesId,
      escrowCount: payload.escrowsCreated.length,
      uniqueSellers: payload.uniqueSellers
    });

    try {
      const parsedSelectedRoutes = payload.calculatedRoutesId
        ? this.parseSelectedRoutes(payload.selectedRoutes)
        : [];

      if (payload.calculatedRoutesId) {
        await this.calculatedRoutesRepository.attachOrderSelection(
          payload.calculatedRoutesId,
          payload.orderId,
          parsedSelectedRoutes
        );
        this.logger.info('Updated calculated_routes with orderId', {
          calculatedRoutesId: payload.calculatedRoutesId,
          orderId: payload.orderId,
          selectedRoutesCount: parsedSelectedRoutes.length
        });
      }

      const fullCalculatedRoutes = payload.calculatedRoutesId
        ? await this.calculatedRoutesRepository.findByOrderId(payload.orderId)
        : null;

      const finalRelayPointId = payload.relayPointId;

      // Grouper les routes par (sellerId, depositCity) — 1 package par groupe
      const routeGroups = this.buildRouteGroups(
        fullCalculatedRoutes?.routes ?? [],
        parsedSelectedRoutes
      );

      if (routeGroups.length === 0) {
        // Fallback : 1 package par vendeur (aucune route calculée)
        this.logger.warn('No route groups resolved, falling back to 1 package per seller', {
          orderId: payload.orderId
        });
        for (const escrow of payload.escrowsCreated) {
          const announceIds = payload.announceIdsBySeller[escrow.sellerId] || [];
          const dimensions = await this.calculatePackageDimensions(announceIds);
          await this.packageService.createPackageFromPayment({
            orderId: payload.orderId,
            sellerId: escrow.sellerId,
            buyerId: payload.buyerId,
            depositCity: '',
            finalRelayPointId,
            ...dimensions,
            description: `Package for order ${payload.orderId} - Seller ${escrow.sellerId}`,
            sellerRoute: null,
          });
        }
        return;
      }

      const createdPackages: Array<Awaited<ReturnType<typeof this.packageService.createPackageFromPayment>>> = [];

      for (const group of routeGroups) {
        const announceIds = payload.announceIdsBySeller[group.sellerId] || [];
        const dimensions = await this.calculatePackageDimensions(announceIds);

        const createdPackage = await this.packageService.createPackageFromPayment({
          orderId: payload.orderId,
          sellerId: group.sellerId,
          buyerId: payload.buyerId,
          depositCity: group.depositCity,
          finalRelayPointId,
          ...dimensions,
          description: `Package for order ${payload.orderId} - Seller ${group.sellerId} (${group.depositCity})`,
          sellerRoute: group.route,
        });

        createdPackages.push(createdPackage);

        this.logger.info('Package created from payment completion', {
          packageId: createdPackage.id,
          trackingCode: createdPackage.code,
          sellerId: group.sellerId,
          depositCity: group.depositCity,
        });
      }

      this.logger.info('All packages created successfully from payment completion', {
        orderId: payload.orderId,
        packagesCount: createdPackages.length,
        packageIds: createdPackages.map(p => p.id)
      });

    } catch (error) {
      this.logger.error(
        'Error processing payment completed event',
        error instanceof Error ? error : new Error(String(error)),
        { orderId: payload.orderId, escrowCount: payload.escrowsCreated.length }
      );
      throw error;
    }
  }

  /**
   * Construit la liste des groupes (sellerId, depositCity) à partir des routes calculées.
   * Chaque groupe correspond à 1 package physique à créer.
   * Si une route a été sélectionnée par le buyer pour ce groupe, elle est incluse.
   */
  private buildRouteGroups(
    routes: DeliveryRoute[],
    selectedRoutes: SelectedRoute[]
  ): RouteGroup[] {
    // Dé-dupliquer les groupes (sellerId, depositCity)
    const seen = new Set<string>();
    const groups: RouteGroup[] = [];

    for (const route of routes) {
      const key = `${route.sellerId}::${route.depositCity}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const resolvedRoute = this.resolveRouteForGroup(
        route.sellerId,
        route.depositCity,
        routes,
        selectedRoutes
      );

      groups.push({
        sellerId: route.sellerId,
        depositCity: route.depositCity,
        route: resolvedRoute,
      });
    }

    return groups;
  }

  /**
   * Résout la route sélectionnée pour un groupe (sellerId, depositCity).
   * Fallback : si une seule route existe pour ce groupe, elle est retournée.
   */
  private resolveRouteForGroup(
    sellerId: string,
    depositCity: string,
    routes: DeliveryRoute[],
    selectedRoutes: SelectedRoute[]
  ): DeliveryRoute | null {
    const selectedRouteId = selectedRoutes
      .find(s => s.sellerId === sellerId && s.depositCity === depositCity)
      ?.routeId;

    if (selectedRouteId) {
      return routes.find(
        r => r.sellerId === sellerId && r.depositCity === depositCity && r.routeId === selectedRouteId
      ) ?? null;
    }

    // Fallback : 1 seule route disponible pour ce groupe
    const groupRoutes = routes.filter(
      r => r.sellerId === sellerId && r.depositCity === depositCity
    );
    return groupRoutes.length === 1 ? groupRoutes[0] : null;
  }

  private async calculatePackageDimensions(announceIds: string[]): Promise<{
    weightGrams: number;
    heightCm: number;
    widthCm: number;
  }> {
    if (announceIds.length === 0) {
      return { weightGrams: 1000, heightCm: 10, widthCm: 15 };
    }

    try {
      const announces = await this.announceService.getMultipleAnnounces(announceIds);

      let totalWeight = 0;
      let maxHeight = 0;
      let maxWidth = 0;

      for (const announce of announces) {
        if (announce?.dimensions) {
          totalWeight += announce.dimensions.weightGrams || 0;
          maxHeight = Math.max(maxHeight, announce.dimensions.lengthCm || 0);
          maxWidth = Math.max(maxWidth, announce.dimensions.thicknessCm || 0);
        }
      }

      if (totalWeight === 0 && maxHeight === 0 && maxWidth === 0) {
        return { weightGrams: 1000, heightCm: 10, widthCm: 15 };
      }

      return { weightGrams: totalWeight, heightCm: maxHeight, widthCm: maxWidth };
    } catch (error) {
      this.logger.warn('Failed to fetch announces for dimensions calculation', {
        announceIds,
        error: error instanceof Error ? error : new Error(String(error))
      });
      return { weightGrams: 1000, heightCm: 10, widthCm: 15 };
    }
  }

  private parseSelectedRoutes(raw: string): SelectedRoute[] {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is SelectedRoute =>
            Boolean(
              item &&
              typeof item.sellerId === 'string' &&
              typeof item.depositCity === 'string' &&
              typeof item.routeId === 'string'
            )
        );
      }
      return [];
    } catch {
      return [];
    }
  }
}
