import { Injectable } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PackageService } from '../services/package.service';
import { LoggerService } from '@lebonplan/shared-logging';

export interface PaymentConfirmedEvent {
  orderId: string;
  sellerId: string;
  buyerId: string;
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

@Injectable()
export class PaymentConfirmedConsumer {
  constructor(
    private readonly packageService: PackageService,
    private readonly logger: LoggerService
  ) {}

  @MessagePattern('payment.confirmed')
  async handlePaymentConfirmed(@Payload() event: PaymentConfirmedEvent) {
    this.logger.info('Received payment confirmed event', { orderId: event.orderId });

    try {
      // Extract package data from payment event
      const item = event.items[0]; // First item for simplicity
      const packageData = {
        orderId: event.orderId,
        sellerId: event.sellerId,
        buyerId: event.buyerId,
        weight: item.weight || 1.0,
        height: item.dimensions?.height || 10,
        width: item.dimensions?.width || 10,
        description: item.description || `Package for order ${event.orderId}`
      };

      // Create package from payment confirmation
      const createdPackage = await this.packageService.createPackageFromPayment(packageData);
      
      this.logger.info('Package created from payment confirmation', {
        packageId: createdPackage.id,
        trackingCode: createdPackage.code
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
}