
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';

@Injectable()
export class HttpAnnounceService implements AnnounceService {
    private readonly announceServiceUrl: string;

    constructor(
        private readonly logger: LoggerService
    ) {
        this.announceServiceUrl = process.env.ANNOUNCE_SERVICE_URL || 'http://localhost:3001';
    }

    async getAnnounceById(announceId: string): Promise<AnnounceInfo | null> {
        try {
            this.logger.debug('Fetching announce via HTTP', {
                announceId,
                serviceUrl: this.announceServiceUrl
            });

            // TODO: Remplacer par vraie implémentation HTTP (axios, fetch)
            const response = await this.makeHttpRequest(`/announces/${announceId}`);

            if (!response) {
                this.logger.debug('Announce not found via HTTP', { announceId });
                return null;
            }

            const announceInfo: AnnounceInfo = {
                id: response.id,
                sellerId: response.sellerId,
                title: response.title,
                price: response.price * 100, // Convert FCFA to cents
                isAvailable: response.status === 'PUBLISHED' && response.isAvailable,
                categoryId: response.categoryId
            };

            this.logger.debug('Announce fetched via HTTP', {
                announceId: announceInfo.id,
                sellerId: announceInfo.sellerId,
                isAvailable: announceInfo.isAvailable
            });

            return announceInfo;

        } catch (error) {
            this.logger.error('HTTP error fetching announce', error as Error, { announceId });
            return null;
        }
    }

    async isAnnounceAvailable(announceId: string): Promise<boolean> {
        try {
            const response = await this.makeHttpRequest(`/announces/${announceId}/availability`);
            return response?.isAvailable || false;
        } catch (error) {
            this.logger.error('HTTP error checking availability', error as Error, { announceId });
            return false;
        }
    }

    async getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]> {
        try {
            this.logger.debug('Fetching multiple announces via HTTP batch', {
                announceIds,
                count: announceIds.length
            });

            const response = await this.makeHttpRequest('/announces/batch', {
                method: 'POST',
                body: { announceIds }
            });

            if (!response?.announces || !Array.isArray(response.announces)) {
                this.logger.warn('Invalid HTTP batch response', { announceIds });
                return [];
            }

            const announceInfos: AnnounceInfo[] = response.announces.map((announce: any) => ({
                id: announce.id,
                sellerId: announce.sellerId,
                title: announce.title,
                price: announce.price * 100,
                isAvailable: announce.status === 'PUBLISHED' && announce.isAvailable,
                categoryId: announce.categoryId
            }));

            this.logger.debug('HTTP batch announces fetched', {
                requestedCount: announceIds.length,
                foundCount: announceInfos.length
            });

            return announceInfos;

        } catch (error) {
            this.logger.error('HTTP error fetching batch announces', error as Error, {
                announceIds,
                count: announceIds.length
            });
            return [];
        }
    }

    // Mock HTTP implementation - à remplacer par axios/fetch
    private async makeHttpRequest(endpoint: string, options?: any): Promise<any> {
        this.logger.debug('HTTP Request (MOCK)', {
            endpoint,
            url: `${this.announceServiceUrl}${endpoint}`,
            method: options?.method || 'GET'
        });

        // SIMULATION pour développement
        if (endpoint.includes('/announces/')) {
            const announceId = endpoint.split('/')[2];

            return {
                id: announceId,
                sellerId: 'seller-123',
                title: `Produit HTTP ${announceId}`,
                price: 150000, // 1500 FCFA
                status: 'PUBLISHED',
                isAvailable: true,
                categoryId: 'electronics'
            };
        }

        if (endpoint.includes('/announces/batch')) {
            const announceIds = options?.body?.announceIds || [];

            return {
                announces: announceIds.map((id: string) => ({
                    id,
                    sellerId: 'seller-batch',
                    title: `Produit HTTP Batch ${id}`,
                    price: 120000,
                    status: 'PUBLISHED',
                    isAvailable: true,
                    categoryId: 'general'
                }))
            };
        }

        if (endpoint.includes('/availability')) {
            return { isAvailable: true };
        }

        throw new HttpException('Endpoint not found', HttpStatus.NOT_FOUND);
    }
}