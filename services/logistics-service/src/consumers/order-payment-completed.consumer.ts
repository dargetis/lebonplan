import { Injectable } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PackageService } from '../services/package.service';
import { LoggerService } from '@lebonplan/shared-logging';

// TODO: Implémenter communication service-à-service avec announces-service 
// pour récupérer les vraies dimensions des produits depuis les annonces
export interface PaymentCompletedEvent {
  orderId: string;
  buyerId: string;
  relayPointId: string; // BUG FIX: Récupéré depuis order.relayPointId 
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
  confirmedAt: Date;
}


@Injectable()
export class OrderPaymentCompletedConsumer {
  constructor(
    private readonly packageService: PackageService,
    private readonly logger: LoggerService
  ) {}

  @MessagePattern('payment.completed')
  async handlePaymentCompleted(@Payload() event: PaymentCompletedEvent) {
    this.logger.info('Received payment completed event', { 
      orderId: event.orderId,
      escrowCount: event.escrowsCreated.length,
      uniqueSellers: event.uniqueSellers
    });

    try {
      // BUG FIX: Utiliser le relayPointId de la commande (point relais choisi par l'acheteur)
      const finalRelayPointId = event.relayPointId;

      // Créer 1 package par vendeur selon escrowsCreated[]
      const createdPackages: Array<Awaited<ReturnType<typeof this.packageService.createPackageFromPayment>>> = [];
      
      for (const escrow of event.escrowsCreated) {
        // TODO: Implémenter communication service-à-service avec announces-service 
        // pour récupérer les vraies dimensions des produits depuis les annonces
        const packageData = {
          orderId: event.orderId,
          sellerId: escrow.sellerId,
          buyerId: event.buyerId,
          finalRelayPointId,
          // Valeurs par défaut temporaires - seront corrigées lors de l'initiation
          weightGrams: 1000,  // 1kg par défaut
          heightCm: 10,       // 10cm par défaut  
          widthCm: 15,        // 15cm par défaut
          description: `Package for order ${event.orderId} - Seller ${escrow.sellerId}`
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
        orderId: event.orderId,
        packagesCount: createdPackages.length,
        packageIds: createdPackages.map(p => p.id)
      });

    } catch (error) {
      this.logger.error(
        'Error processing payment completed event',
        error instanceof Error ? error : new Error(String(error)),
        { orderId: event.orderId, escrowCount: event.escrowsCreated.length }
      );
      throw error;
    }
  }

}