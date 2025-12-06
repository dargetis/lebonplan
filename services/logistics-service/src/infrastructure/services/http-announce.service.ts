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
    depositAddressId?: string; // Adresse de dépôt du vendeur
    preferredRelayPointIds?: string[]; // Points relais préférés
    seller: AnnouncementSeller;
    weight?: number;        // en kilogrammes
    length?: number;        // en centimètres
    thickness?: number;     // en centimètres
}

interface AnnouncementApiResponse {
    statusCode: number;
    message: string;
    data: AnnouncementData;
}

@Injectable()
export class HttpAnnounceService implements AnnounceService {
    private readonly announceServiceUrl: string;

    constructor(private readonly logger: LoggerService) {
        this.announceServiceUrl = process.env.ANNOUNCE_SERVICE_URL || 'http://localhost:3003';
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
                depositAddressId: announcementData.depositAddressId || '', // Adresse de dépôt (obligatoire, valeur par défaut si manquante)
                preferredRelayPointIds: announcementData.preferredRelayPointIds || [], // Points relais préférés (obligatoire)
                dimensions: {
                    weightKg: announcementData.weight,
                    lengthCm: announcementData.length,
                    thicknessCm: announcementData.thickness,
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
            this.logger.debug('Fetching multiple announces via HTTP', {
                announceIds,
                count: announceIds.length,
                serviceUrl: this.announceServiceUrl,
            });

            // Fetch all announces in parallel
            const promises = announceIds.map(async announceId => {
                try {
                    const response = await this.makeHttpRequest(`/announcements/${announceId}`);
                    if (!response) return null;

                    const announcement = response.data;
                    return {
                        id: announcement.id,
                        sellerId: announcement.seller.id.toString(),
                        title: announcement.title,
                        price: Math.round(announcement.price * 100),
                        isAvailable: announcement.stockQuantity > 0,
                        categoryId: announcement.categoryId,
                        city: announcement.city || '',
                        depositAddressId: announcement.depositAddressId || '',
                        preferredRelayPointIds: announcement.preferredRelayPointIds || [],
                        dimensions: {
                            weightKg: announcement.weight,
                            lengthCm: announcement.length,
                            thicknessCm: announcement.thickness,
                        },
                    } as AnnounceInfo;
                } catch (error) {
                    this.logger.warn('Failed to fetch individual announcement', {
                        announceId,
                        error: error instanceof Error ? error : new Error(String(error)),
                    });
                    return null;
                }
            });

            const results = await Promise.all(promises);
            const announceInfos = results.filter(
                (announce): announce is AnnounceInfo => announce !== null,
            );

            this.logger.debug('HTTP multiple announces fetched', {
                requestedCount: announceIds.length,
                foundCount: announceInfos.length,
            });

            return announceInfos;
        } catch (error) {
            this.logger.error('HTTP error fetching multiple announces', error as Error, {
                announceIds,
                count: announceIds.length,
            });
            return [];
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
