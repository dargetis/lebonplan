import { Controller, Inject } from '@nestjs/common';
import { EventPattern, Payload, Ctx, KafkaContext, MessagePattern } from '@nestjs/microservices';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_EVENTS } from '@lebonplan/shared-kafka';

import { ConfirmShippingUseCase } from '../../application/use-cases/escrows/commands/confirm-shipping.usecase';
import { ConfirmDeliveryUseCase } from '../../application/use-cases/escrows/commands/confirm-delivery.usecase';
import { ConfirmShippingCommand } from '../../application/use-cases/escrows/commands/confirm-shipping.command';
import { ConfirmDeliveryCommand } from '../../application/use-cases/escrows/commands/confirm-delivery.command';
import { EscrowRepository } from '../../application/ports/escrow.repository';
import { ESCROW_REPOSITORY } from '../../application/common/injection-tokens';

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

interface PackageGeneratedEvent {
    packageId: string;
    trackingCode: string;
    orderId: string;
    sellerId: string;
    buyerId: string;
    weightGrams: number;
    heightCm: number;
    widthCm: number;
    qrCodePath: string;
    deliveryId: string;
    timestamp: Date;
}

@Controller()
export class LogisticsEventHandler {
    constructor(
        private readonly confirmShippingUseCase: ConfirmShippingUseCase,
        private readonly confirmDeliveryUseCase: ConfirmDeliveryUseCase,
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly logger: LoggerService
    ) { }

    @EventPattern('logistics.package.shipped')
    async handlePackageShipped(
        @Payload() event: PackageShippedEvent,
        @Ctx() _context: KafkaContext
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
        @Ctx() _context: KafkaContext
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

    @MessagePattern(KAFKA_EVENTS['logistics-service'].PACKAGE_GENERATED)
    async handlePackageGenerated(@Payload() event: PackageGeneratedEvent): Promise<void> {
        this.logger.info('Package generated event received', {
            packageId: event.packageId,
            orderId: event.orderId,
            sellerId: event.sellerId,
            deliveryId: event.deliveryId
        });

        try {
            // Trouver l'escrow correspondant à cette commande et ce vendeur
            const escrow = await this.escrowRepository.findByOrderAndSeller(
                event.orderId,
                event.sellerId
            );

            if (!escrow) {
                this.logger.warn('No escrow found for package generated event', {
                    packageId: event.packageId,
                    orderId: event.orderId,
                    sellerId: event.sellerId
                });
                return;
            }

            // Assigner le deliveryId comme shippingId à l'escrow
            const escrowWithShipping = escrow.assignShipping(event.deliveryId);
            await this.escrowRepository.update(escrowWithShipping);

            this.logger.info('Escrow updated with shipping ID from package generation', {
                escrowId: escrow.id,
                packageId: event.packageId,
                deliveryId: event.deliveryId,
                orderId: event.orderId,
                sellerId: event.sellerId
            });

        } catch (error) {
            this.logger.error('Failed to process package generated event', error as Error, {
                packageId: event.packageId,
                orderId: event.orderId,
                sellerId: event.sellerId
            });
            throw error;
        }
    }
}