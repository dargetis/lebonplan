/**
 * Convention de nommage des services d'appels externes :
 * 
 * Fichier : {microservice}.{protocol}.service.ts
 * Classe  : {Microservice}{Protocol}Service
 * 
 * Exemples :
 * - announce.http.service.ts     → AnnounceHttpService
 * - announce.kafka.service.ts    → AnnounceKafkaService
 * - announce.mock.service.ts     → AnnounceMockService
 * - payment.http.service.ts      → PaymentHttpService
 * - payment.mock.service.ts      → PaymentMockService
 * 
 * Protocoles supportés : http, kafka, mock, grpc, tcp, etc.
 */

import { Injectable } from '@nestjs/common';
import {
    createSharedHttpClient,
    SharedHttpClient,
    SharedHttpError,
} from '@lebonplan/shared-http';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';

interface AnnouncementSeller {
    id: number;
    name: string;
    email: string;
}

interface AnnouncementData {
    id: string;
    title: string;
    price: number;
    stockQuantity: number;
    categoryId: string;
    city?: string;
    depositAddressId: string;
    preferredRelayPointIds?: string[];
    seller: AnnouncementSeller;
    weightGrams?: number;
    lengthCm?: number;
    thicknessCm?: number;
}

interface AnnouncementApiResponse {
    statusCode: number;
    message: string;
    data: AnnouncementData;
}

interface BatchAnnouncementApiResponse {
    statusCode: number;
    message: string;
    data: AnnouncementData[];
}

@Injectable()
export class AnnounceHttpService implements AnnounceService {
    private readonly announceServiceUrl: string;
    private readonly httpClient: SharedHttpClient;

    constructor(private readonly logger: LoggerService) {
        const announcementsServiceBaseUrl = (process.env.ANNOUNCEMENTS_SERVICE_BASE_URL || 'http://localhost:3003').replace(/\/+$/, '');
        const announcementsServiceUrlPrefix = (process.env.ANNOUNCEMENTS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
        this.announceServiceUrl = announcementsServiceUrlPrefix ? `${announcementsServiceBaseUrl}/${announcementsServiceUrlPrefix}` : announcementsServiceBaseUrl;
        this.httpClient = createSharedHttpClient({
            serviceName: 'logistics-service',
            baseUrl: this.announceServiceUrl,
            timeoutMs: 10000,
            retry: {
                retries: 2,
                baseDelayMs: 300,
            },
            breaker: {
                enabled: true,
                errorThresholdPercentage: 50,
                resetTimeoutMs: 15000,
            },
            logger: {
                debug: (message, meta) => this.logger.debug(message, meta),
                info: (message, meta) => this.logger.info(message, meta),
                warn: (message, meta) => this.logger.warn(message, meta),
                error: (message, error, meta) => this.logger.error(message, error, meta),
            },
        });
    }

    async getAnnounceById(announceId: string): Promise<AnnounceInfo | null> {
        try {
            this.logger.debug('Fetching announce via HTTP', {
                announceId,
                serviceUrl: this.announceServiceUrl,
            });

            const response = await this.makeHttpRequest(`/announcements/${announceId}`);

            if (!response) {
                this.logger.debug('Announce not found via HTTP', { announceId });
                return null;
            }

            const announcementData = response.data;

            const announceInfo: AnnounceInfo = {
                id: announcementData.id,
                sellerId: announcementData.seller.id.toString(),
                title: announcementData.title,
                price: announcementData.price,
                isAvailable: announcementData.stockQuantity > 0,
                categoryId: announcementData.categoryId,
                city: announcementData.city || '',
                depositAddressId: announcementData.depositAddressId || '',
                preferredRelayPointIds: announcementData.preferredRelayPointIds || [],
                dimensions: {
                    weightGrams: announcementData.weightGrams,
                    lengthCm: announcementData.lengthCm,
                    thicknessCm: announcementData.thicknessCm,
                },
            };

            this.logger.debug('Announce fetched via HTTP', {
                announceId: announceInfo.id,
                sellerId: announceInfo.sellerId,
                isAvailable: announceInfo.isAvailable,
                hasDimensions: !!announceInfo.dimensions,
            });

            return announceInfo;
        } catch (error) {
            this.logger.error('HTTP error fetching announce', error as Error, {
                announceId,
                serviceUrl: this.announceServiceUrl,
            });
            return null;
        }
    }

    async getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]> {
        try {
            this.logger.debug('Fetching multiple announces via HTTP batch endpoint', {
                announceIds,
                count: announceIds.length,
                serviceUrl: this.announceServiceUrl,
            });

            const idsParam = announceIds.join(',');
            const response = await this.makeBatchHttpRequest(`/announcements/batch?ids=${idsParam}`);

            if (!response || !response.data || !Array.isArray(response.data)) {
                this.logger.warn('Invalid batch response or empty data', {
                    hasResponse: !!response,
                    hasData: !!response?.data,
                    isArray: Array.isArray(response?.data),
                });
                return [];
            }

            const announceInfos: AnnounceInfo[] = response.data.map((announcement: AnnouncementData) => ({
                id: announcement.id,
                sellerId: announcement.seller.id.toString(),
                title: announcement.title,
                price: announcement.price,
                isAvailable: announcement.stockQuantity > 0,
                categoryId: announcement.categoryId,
                city: announcement.city || '',
                depositAddressId: announcement.depositAddressId || '',
                preferredRelayPointIds: announcement.preferredRelayPointIds || [],
                dimensions: {
                    weightGrams: announcement.weightGrams,
                    lengthCm: announcement.lengthCm,
                    thicknessCm: announcement.thicknessCm,
                },
            }));

            this.logger.debug('HTTP batch announces fetched', {
                requestedCount: announceIds.length,
                foundCount: announceInfos.length,
            });

            return announceInfos;
        } catch (error) {
            this.logger.error('HTTP error fetching batch announces', error as Error, {
                announceIds,
                count: announceIds.length,
            });
            return [];
        }
    }

    private async makeBatchHttpRequest(
        endpoint: string,
    ): Promise<BatchAnnouncementApiResponse | null> {
        try {
            const data = await this.httpClient.get<BatchAnnouncementApiResponse>(endpoint);

            if (data.statusCode !== 200) {
                this.logger.warn('API returned error status', {
                    statusCode: data.statusCode,
                    message: data.message,
                });
                return null;
            }

            return data;
        } catch (error) {
            if (error instanceof SharedHttpError && error.status === 404) {
                return null;
            }

            this.logger.error('HTTP batch request failed', error as Error, {
                endpoint,
                baseUrl: this.announceServiceUrl,
            });
            throw error;
        }
    }

    private async makeHttpRequest(
        endpoint: string,
    ): Promise<AnnouncementApiResponse | null> {
        try {
            const data = await this.httpClient.get<AnnouncementApiResponse>(endpoint, {
                timeoutMs: 5000,
            });

            if (data.statusCode !== 200) {
                this.logger.warn('API returned error status', {
                    statusCode: data.statusCode,
                    message: data.message,
                });
                return null;
            }

            return data;
        } catch (error) {
            if (error instanceof SharedHttpError && error.status === 404) {
                return null;
            }

            this.logger.error('HTTP request failed', error as Error, {
                endpoint,
                baseUrl: this.announceServiceUrl,
            });
            throw error;
        }
    }
}

