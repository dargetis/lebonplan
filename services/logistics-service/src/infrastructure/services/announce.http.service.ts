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
    price: number; // Prix en FCFA
    stockQuantity: number;
    categoryId: string;
    city?: string; // Ville de l'annonce
    depositAddressId: string; // Adresse de dépôt du vendeur (REQUIS)
    preferredRelayPointIds?: string[]; // Points relais préférés configurés par le vendeur (optionnel)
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

    constructor(private readonly logger: LoggerService) {
        const announcementsServiceBaseUrl = (process.env.ANNOUNCEMENTS_SERVICE_BASE_URL || 'http://localhost:3003').replace(/\/+$/, '');
        const announcementsServiceUrlPrefix = (process.env.ANNOUNCEMENTS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
        this.announceServiceUrl = announcementsServiceUrlPrefix ? `${announcementsServiceBaseUrl}/${announcementsServiceUrlPrefix}` : announcementsServiceBaseUrl;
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

            // Le service announcements retourne { statusCode, message, data }
            const announcementData = response.data;

            const announceInfo: AnnounceInfo = {
                id: announcementData.id,
                sellerId: announcementData.seller.id.toString(), // Convert number to string
                title: announcementData.title,
                price: Math.round(announcementData.price * 100), // Convert FCFA to cents
                isAvailable: announcementData.stockQuantity > 0, // Basé sur stockQuantity
                categoryId: announcementData.categoryId,
                city: announcementData.city || '', // Ville (obligatoire, valeur par défaut si manquante)
                depositAddressId: announcementData.depositAddressId || '', // Adresse de dépôt (REQUIS)
                preferredRelayPointIds: announcementData.preferredRelayPointIds || [], // Points relais préférés (optionnel, tableau vide par défaut)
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

            // Utiliser le nouvel endpoint batch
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

            // Mapper les annonces retournées vers AnnounceInfo
            const announceInfos: AnnounceInfo[] = response.data.map((announcement: AnnouncementData) => ({
                id: announcement.id,
                sellerId: announcement.seller.id.toString(),
                title: announcement.title,
                price: Math.round(announcement.price * 100), // Convert FCFA to cents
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
        const url = `${this.announceServiceUrl}${endpoint}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                signal: AbortSignal.timeout(10000), // 10 second timeout pour batch
            });

            if (!response.ok) {
                if (response.status === 404) {
                    this.logger.debug('Batch announcements not found', {
                        url,
                        status: response.status,
                        statusText: response.statusText,
                    });
                    return null;
                }

                this.logger.warn('HTTP batch request failed', {
                    url,
                    status: response.status,
                    statusText: response.statusText,
                });

                if (response.status >= 500) {
                    throw new Error(`Server error: ${response.status} ${response.statusText}`);
                }

                return null;
            }

            const data = (await response.json()) as BatchAnnouncementApiResponse;

            if (data.statusCode !== 200) {
                this.logger.warn('API returned error status', {
                    url,
                    statusCode: data.statusCode,
                    message: data.message,
                });
                return null;
            }

            return data;
        } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') {
                this.logger.error('HTTP batch request timeout', error, { url });
                throw new Error(`Request timeout for ${url}`);
            }

            this.logger.error('HTTP batch request failed', error as Error, { url });
            throw error;
        }
    }

    private async makeHttpRequest(
        endpoint: string,
    ): Promise<AnnouncementApiResponse | null> {
        const url = `${this.announceServiceUrl}${endpoint}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                // Add timeout
                signal: AbortSignal.timeout(5000), // 5 second timeout
            });

            if (!response.ok) {
                if (response.status === 404) {
                    this.logger.debug('Announce not found', {
                        url,
                        status: response.status,
                        statusText: response.statusText,
                    });
                    return null;
                }

                this.logger.warn('HTTP request failed', {
                    url,
                    status: response.status,
                    statusText: response.statusText,
                });

                if (response.status >= 500) {
                    throw new Error(`Server error: ${response.status} ${response.statusText}`);
                }

                return null;
            }

            const data = (await response.json()) as AnnouncementApiResponse;

            if (data.statusCode !== 200) {
                this.logger.warn('API returned error status', {
                    url,
                    statusCode: data.statusCode,
                    message: data.message,
                });
                return null;
            }

            return data;
        } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') {
                this.logger.error('HTTP request timeout', error, { url });
                throw new Error(`Request timeout for ${url}`);
            }

            this.logger.error('HTTP request failed', error as Error, { url });
            throw error;
        }
    }
}
