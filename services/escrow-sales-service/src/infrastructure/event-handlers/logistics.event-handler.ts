import { Injectable, Controller } from '@nestjs/common';
import { EventPattern, Payload, Ctx, KafkaContext } from '@nestjs/microservices';
import { LoggerService } from '@lebonplan/shared-logging';

import { ConfirmShippingUseCase } from '../../application/use-cases/escrows/commands/confirm-shipping.usecase';
import { ConfirmDeliveryUseCase } from '../../application/use-cases/escrows/commands/confirm-delivery.usecase';
import { ConfirmShippingCommand } from '../../application/use-cases/escrows/commands/confirm-shipping.command';
import { ConfirmDeliveryCommand } from '../../application/use-cases/escrows/commands/confirm-delivery.command';

interface PackageShippedEvent {
    shippingId: string;
    escrowId: string;
    orderId: string;
    sellerId: string;
    trackingNumber: string;
    shippedAt: string;
    estimatedDeliveryDate?: string;
    transporterName?: string;
    relayPointId: string;
}

interface PackageDeliveredEvent {
    shippingId: string;
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    deliveredAt: string;
    confirmedBy: string;
    relayPointId: string;
    signature?: string;
}

@Controller()
export class LogisticsEventHandler {
    constructor(
        private readonly confirmShippingUseCase: ConfirmShippingUseCase,
        private readonly confirmDeliveryUseCase: ConfirmDeliveryUseCase,
        private readonly logger: LoggerService
    ) { }

    @EventPattern('logistics.package.shipped')
    async handlePackageShipped(
        @Payload() event: PackageShippedEvent,
        @Ctx() context: KafkaContext
    ): Promise<void> {
        // Validation du payload
        if (!event || typeof event !== 'object') {
            this.logger.error('Invalid package shipped event payload', new Error('Event payload is null or not an object'));
            throw new Error('Invalid event payload');
        }

        const requiredFields = ['shippingId', 'escrowId', 'orderId', 'sellerId', 'shippedAt'];
        const missingFields = requiredFields.filter(field => !event[field]);

        if (missingFields.length > 0) {
            this.logger.error('Missing required fields in package shipped event', new Error(`Missing fields: ${missingFields.join(', ')}`));
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Package shipped event received', {
            shippingId: event.shippingId,
            escrowId: event.escrowId,
            orderId: event.orderId,
            sellerId: event.sellerId,
            trackingNumber: event.trackingNumber
        });

        try {
            // Créer la commande
            const command = new ConfirmShippingCommand(
                event.escrowId,
                event.shippingId,
                event.trackingNumber,
                new Date(event.shippedAt),
                event.transporterName,
                event.estimatedDeliveryDate ? new Date(event.estimatedDeliveryDate) : undefined
            );

            // Exécuter le Use Case
            const result = await this.confirmShippingUseCase.execute(command, this.logger);

            if (result.isFailure) {
                this.logger.error('Failed to confirm shipping', new Error(result.error), {
                    escrowId: event.escrowId,
                    shippingId: event.shippingId,
                    error: new Error(result.error)
                });
                throw new Error(`Shipping confirmation failed: ${result.error}`);
            }

            this.logger.info('Package shipping confirmed successfully', {
                escrowId: result.value.escrowId,
                orderId: result.value.orderId,
                sellerId: result.value.sellerId,
                status: result.value.status,
                trackingNumber: result.value.trackingNumber
            });

        } catch (error) {
            this.logger.error('Error processing package shipped event', error as Error, {
                escrowId: event.escrowId,
                shippingId: event.shippingId,
                orderId: event.orderId
            });
            throw error;
        }
    }

    @EventPattern('logistics.package.delivered')
    async handlePackageDelivered(
        @Payload() event: PackageDeliveredEvent,
        @Ctx() context: KafkaContext
    ): Promise<void> {
        // Validation du payload
        if (!event || typeof event !== 'object') {
            this.logger.error('Invalid package delivered event payload', new Error('Event payload is null or not an object'));
            throw new Error('Invalid event payload');
        }

        const requiredFields = ['shippingId', 'escrowId', 'orderId', 'buyerId', 'sellerId', 'deliveredAt'];
        const missingFields = requiredFields.filter(field => !event[field]);

        if (missingFields.length > 0) {
            this.logger.error('Missing required fields in package delivered event', new Error(`Missing fields: ${missingFields.join(', ')}`));
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        this.logger.info('Package delivered event received', {
            shippingId: event.shippingId,
            escrowId: event.escrowId,
            orderId: event.orderId,
            buyerId: event.buyerId,
            sellerId: event.sellerId,
            confirmedBy: event.confirmedBy
        });

        try {
            // Créer la commande
            const command = new ConfirmDeliveryCommand(
                event.escrowId,
                event.shippingId,
                event.buyerId,
                event.sellerId,
                new Date(event.deliveredAt),
                event.confirmedBy,
                event.signature,
                event.relayPointId
            );

            // Exécuter le Use Case
            const result = await this.confirmDeliveryUseCase.execute(command, this.logger);

            if (result.isFailure) {
                this.logger.error('Failed to confirm delivery', new Error(result.error), {
                    escrowId: event.escrowId,
                    shippingId: event.shippingId,
                    error: new Error(result.error)
                });
                throw new Error(`Delivery confirmation failed: ${result.error}`);
            }

            this.logger.info('Package delivery confirmed successfully', {
                escrowId: result.value.escrowId,
                orderId: result.value.orderId,
                buyerId: result.value.buyerId,
                sellerId: result.value.sellerId,
                status: result.value.status,
                amount: result.value.amount,
                amountInFCFA: result.value.amountInFCFA,
                transferId: result.value.transferId,
                transferStatus: result.value.transferStatus
            });

        } catch (error) {
            this.logger.error('Error processing package delivered event', error as Error, {
                escrowId: event.escrowId,
                shippingId: event.shippingId,
                orderId: event.orderId
            });
            throw error;
        }
    }
}