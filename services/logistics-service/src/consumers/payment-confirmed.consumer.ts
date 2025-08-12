import { Injectable } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PackageService } from '../services/package.service';
import { LoggerService } from '@lebonplan/shared-logging';

export interface PaymentConfirmedEvent {
  orderId: string;
  sellerId: string;
  buyerId: string;
  finalRelayPointId?: string; // Final delivery relay point from order
  amount: number;
  items: Array<{
    weight?: number;
    dimensions?: {
      length: number;
      width: number;
      height: number;
    };
    description?: string;
  }>;
  timestamp: Date;
}

export interface OrderFinalizedEvent {
  orderId: string;
  sellerId: string;
  buyerId: string;
  finalRelayPointId?: string; // Final delivery relay point from order
  amount: number;
  items: Array<{
    weight?: number;
    dimensions?: {
      length: number;
      width: number;
      height: number;
    };
    description?: string;
  }>;
  timestamp: Date;
  status: 'finalized';
}

@Injectable()
export class PaymentConfirmedConsumer {
  constructor(
    private readonly packageService: PackageService,
    private readonly logger: LoggerService
  ) {}

  @MessagePattern('payment.confirmed')
  async handlePaymentConfirmed(@Payload() event: PaymentConfirmedEvent) {
    this.logger.info('Received payment confirmed event', { 
      orderId: event.orderId,
      finalRelayPointId: event.finalRelayPointId 
    });

    try {
      // Extract package data from payment event
      const item = event.items[0]; // First item for simplicity
      const packageData = {
        orderId: event.orderId,
        sellerId: event.sellerId,
        buyerId: event.buyerId,
        finalRelayPointId: event.finalRelayPointId,
        weightGrams: Math.round((item.weight || 1.0) * 1000), // kg vers grammes
        heightCm: item.dimensions?.height || 10,
        widthCm: item.dimensions?.width || 10,
        description: item.description || `Package for order ${event.orderId}`
      };

      // Create package from payment confirmation
      const createdPackage = await this.packageService.createPackageFromPayment(packageData);
      
      this.logger.info('Package created from payment confirmation', {
        packageId: createdPackage.id,
        trackingCode: createdPackage.code,
        finalRelayPointId: createdPackage.finalRelayPointId
      });

    } catch (error) {
      this.logger.error(
        'Error processing payment confirmed event',
        error instanceof Error ? error : new Error(String(error)),
        { orderId: event.orderId }
      );
      throw error;
    }
  }

  @MessagePattern('order.finalized')
  async handleOrderFinalized(@Payload() event: OrderFinalizedEvent) {
    this.logger.info('Received order finalized event', { 
      orderId: event.orderId,
      finalRelayPointId: event.finalRelayPointId 
    });

    try {
      // Extract package data from order finalized event
      const item = event.items[0]; // First item for simplicity
      const packageData = {
        orderId: event.orderId,
        sellerId: event.sellerId,
        buyerId: event.buyerId,
        finalRelayPointId: event.finalRelayPointId,
        weightGrams: Math.round((item.weight || 1.0) * 1000), // kg vers grammes
        heightCm: item.dimensions?.height || 10,
        widthCm: item.dimensions?.width || 10,
        description: item.description || `Package for order ${event.orderId}`
      };

      // Create package from order finalization
      const createdPackage = await this.packageService.createPackageFromPayment(packageData);
      
      this.logger.info('Package created from order finalization', {
        packageId: createdPackage.id,
        trackingCode: createdPackage.code,
        finalRelayPointId: createdPackage.finalRelayPointId
      });

    } catch (error) {
      this.logger.error(
        'Error processing order finalized event',
        error instanceof Error ? error : new Error(String(error)),
        { orderId: event.orderId }
      );
      throw error;
    }
  }
}