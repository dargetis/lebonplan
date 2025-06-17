import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { v4 as uuidv4 } from 'uuid';

import { LogisticsService, CreateShippingRequest, CreateShippingResponse } from '../../application/ports/logistics.service';

@Injectable()
export class MockLogisticsService implements LogisticsService {
    constructor(private readonly logger: LoggerService) { }

    async createShippingRequest(request: CreateShippingRequest): Promise<CreateShippingResponse> {
        try {
            this.logger.info('Mock: Creating shipping request', {
                escrowId: request.escrowId,
                orderId: request.orderId,
                sellerId: request.sellerId,
                buyerId: request.buyerId,
                relayPointId: request.relayPointId
            });

            // Simuler un délai réseau
            await this.delay(100);

            // Générer un ID de shipping et tracking number
            const shippingId = `ship_${uuidv4().substring(0, 8)}`;
            const trackingNumber = `TRK${Date.now()}`;

            // Simuler une date de livraison estimée (3-5 jours)
            const estimatedDeliveryDate = new Date();
            estimatedDeliveryDate.setDate(estimatedDeliveryDate.getDate() + Math.floor(Math.random() * 3) + 3);

            const response: CreateShippingResponse = {
                shippingId,
                escrowId: request.escrowId,
                orderId: request.orderId,
                status: 'SHIPPING_CREATED',
                trackingNumber,
                estimatedDeliveryDate,
                message: `✅ MOCK: Shipping request created. Tracking: ${trackingNumber}. Estimated delivery: ${estimatedDeliveryDate.toLocaleDateString()}.`
            };

            this.logger.info('Mock: Shipping request created successfully', {
                shippingId,
                trackingNumber,
                estimatedDeliveryDate: estimatedDeliveryDate.toISOString(),
                escrowId: request.escrowId
            });

            return response;

        } catch (error) {
            this.logger.error('Mock: Failed to create shipping request', error as Error, {
                escrowId: request.escrowId,
                orderId: request.orderId
            });
            throw new Error(`Mock Logistics Service Error: ${error.message}`);
        }
    }

    async getShippingStatus(shippingId: string): Promise<any> {
        try {
            this.logger.debug('Mock: Getting shipping status', { shippingId });

            await this.delay(50);

            // Simuler différents statuts selon l'ID
            const statuses = ['SHIPPING_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'AT_RELAY_POINT', 'DELIVERED'];
            const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

            const status = {
                shippingId,
                status: randomStatus,
                currentLocation: 'Mock Relay Point',
                estimatedDeliveryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // +2 jours
                trackingHistory: [
                    {
                        status: 'SHIPPING_CREATED',
                        location: 'Mock Warehouse',
                        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // -1 jour
                        message: 'Shipping request created'
                    },
                    {
                        status: randomStatus,
                        location: 'Mock Relay Point',
                        timestamp: new Date(),
                        message: `Package is ${randomStatus.toLowerCase().replace('_', ' ')}`
                    }
                ]
            };

            this.logger.debug('Mock: Shipping status retrieved', {
                shippingId,
                status: randomStatus
            });

            return status;

        } catch (error) {
            this.logger.error('Mock: Failed to get shipping status', error as Error, { shippingId });
            throw new Error(`Mock Logistics Service Error: ${error.message}`);
        }
    }

    async isAvailable(): Promise<boolean> {
        // Mock service est toujours disponible
        this.logger.debug('Mock: Logistics service availability check');
        await this.delay(10);
        return true;
    }

    // Méthode utilitaire pour simuler les délais réseau
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}