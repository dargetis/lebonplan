import { Injectable, Inject, Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { PackageService } from '../services/package.service';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_EVENTS, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
import { AnnounceService } from '../application/ports/announce.service';
import { ANNOUNCE_SERVICE } from '../modules/shared.module';
import { CalculatedRoutesRepository } from '../repositories/calculated-routes.repository';
import { DeliveryRoute } from '../services/delivery-pricing.service';

// ✅ Communication service-à-service avec announces-service implémentée
export interface PaymentCompletedEvent {
  orderId: string;
  buyerId: string;
  relayPointId: string; // BUG FIX: Récupéré depuis order.relayPointId 
  calculatedRoutesId: string; // ✅ AJOUTÉ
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
  announceIdsBySeller: Record<string, string[]>; // ✅ AJOUTÉ : announceIds par vendeur
  confirmedAt: Date;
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
    this.logger.info('Received payment completed event', {
      orderId: payload.orderId,
      calculatedRoutesId: payload.calculatedRoutesId,
      escrowCount: payload.escrowsCreated.length,
      uniqueSellers: payload.uniqueSellers
    });

    try {
      // Mettre à jour calculated_routes avec orderId et résoudre les routes par vendeur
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

      // Récupérer l'enregistrement complet pour accéder aux steps de chaque route vendeur
      const fullCalculatedRoutes = payload.calculatedRoutesId
        ? await this.calculatedRoutesRepository.findByOrderId(payload.orderId)
        : null;

      // BUG FIX: Utiliser le relayPointId de la commande (point relais choisi par l'acheteur)
      const finalRelayPointId = payload.relayPointId;

      // Créer 1 package par vendeur selon escrowsCreated[]
      const createdPackages: Array<Awaited<ReturnType<typeof this.packageService.createPackageFromPayment>>> = [];

      for (const escrow of payload.escrowsCreated) {
        // Récupérer les dimensions réelles depuis les annonces
        const announceIds = payload.announceIdsBySeller[escrow.sellerId] || [];
        const dimensions = await this.calculatePackageDimensions(announceIds);

        // Résoudre la route sélectionnée pour ce vendeur — sera copiée en steps réels en BD
        const sellerRoute = fullCalculatedRoutes
          ? this.resolveSellerRoute(fullCalculatedRoutes.routes ?? [], escrow.sellerId, parsedSelectedRoutes)
          : null;

        const packageData = {
          orderId: payload.orderId,
          sellerId: escrow.sellerId,
          buyerId: payload.buyerId,
          finalRelayPointId,
          weightGrams: dimensions.weightGrams,
          heightCm: dimensions.heightCm,
          widthCm: dimensions.widthCm,
          description: `Package for order ${payload.orderId} - Seller ${escrow.sellerId} (${announceIds.length} items)`,
          sellerRoute,
        };

        const createdPackage = await this.packageService.createPackageFromPayment(packageData);
        createdPackages.push(createdPackage);

        this.logger.info('Package created from payment completion', {
          packageId: createdPackage.id,
          trackingCode: createdPackage.code,
          sellerId: escrow.sellerId,
          escrowId: escrow.escrowId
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

  private async calculatePackageDimensions(announceIds: string[]): Promise<{
    weightGrams: number;
    heightCm: number;
    widthCm: number;
  }> {
    if (announceIds.length === 0) {
      // Valeurs par défaut si pas d'annonces
      return {
        weightGrams: 1000,
        heightCm: 10,
        widthCm: 15
      };
    }

    try {
      // Récupérer toutes les annonces en parallèle
      const announces = await this.announceService.getMultipleAnnounces(announceIds);

      let totalWeight = 0;
      let maxHeight = 0;
      let maxWidth = 0;

      // Calculer les dimensions agrégées
      for (const announce of announces) {
        if (announce?.dimensions) {
          totalWeight += announce.dimensions.weightGrams || 0;
          // Utiliser length et thickness comme dimensions principales
          maxHeight = Math.max(maxHeight, announce.dimensions.lengthCm || 0);
          maxWidth = Math.max(maxWidth, announce.dimensions.thicknessCm || 0);
        }
      }

      // Valeurs par défaut si aucune dimension trouvée
      if (totalWeight === 0 && maxHeight === 0 && maxWidth === 0) {
        return {
          weightGrams: 1000,
          heightCm: 10,
          widthCm: 15
        };
      }

      return {
        weightGrams: totalWeight,
        heightCm: maxHeight,
        widthCm: maxWidth
      };
    } catch (error) {
      this.logger.warn('Failed to fetch announces for dimensions calculation', {
        announceIds,
        error: error instanceof Error ? error : new Error(String(error))
      });

      // Retourner les valeurs par défaut en cas d'erreur
      return {
        weightGrams: 1000,
        heightCm: 10,
        widthCm: 15
      };
    }
  }

  private resolveSellerRoute(
    routes: Array<{ routeId: string; sellerId: string; steps: any[]; weightGrams: number; buyerPriceFCFA: number; sellerPriceFCFA: number; estimatedDays: number }>,
    sellerId: string,
    selectedRoutes: Array<{ sellerId: string; routeId: string }>,
  ): DeliveryRoute | null {
    const selectedRouteId = selectedRoutes.find(s => s.sellerId === sellerId)?.routeId;
    if (selectedRouteId) {
      return (routes.find(r => r.sellerId === sellerId && r.routeId === selectedRouteId) ?? null) as DeliveryRoute | null;
    }
    const sellerRoutes = routes.filter(r => r.sellerId === sellerId);
    return sellerRoutes.length === 1 ? sellerRoutes[0] as DeliveryRoute : null;
  }

  private parseSelectedRoutes(raw: string): Array<{ sellerId: string; routeId: string }> {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is { sellerId: string; routeId: string } => {
            return Boolean(item && typeof item.sellerId === 'string' && typeof item.routeId === 'string');
          });
      }

      if (parsed && typeof parsed === 'object') {
        return Object.entries(parsed)
          .filter((entry): entry is [string, string] => typeof entry[0] === 'string' && typeof entry[1] === 'string')
          .map(([sellerId, routeId]) => ({ sellerId, routeId }));
      }

      return [];
    } catch {
      return [];
    }
  }

}
