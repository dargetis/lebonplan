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

import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';
import { timeout, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Injectable()
export class AnnounceKafkaService implements AnnounceService {
    constructor(
        @Inject('ANNOUNCE_SERVICE') private readonly client: ClientProxy,
        private readonly logger: LoggerService
    ) { }

    async getAnnounceById(announceId: string): Promise<AnnounceInfo | null> {
        try {
            this.logger.debug('Requesting announce via NestJS microservice', { announceId });

            const response = await this.client
                .send('get_announce', { announceId })
                .pipe(
                    timeout(5000), // 5 secondes timeout
                    catchError(error => {
                        this.logger.error('Microservice call failed', error, { announceId });
                        return of(null);
                    })
                )
                .toPromise();

            if (!response) {
                this.logger.debug('Announce not found via microservice', { announceId });
                return null;
            }

            const announceInfo: AnnounceInfo = {
                id: response.id,
                sellerId: response.sellerId,
                title: response.title,
                price: response.price * 100, // Convert FCFA to cents
                isAvailable: response.status === 'PUBLISHED' && response.isAvailable,
                stockQuantity: response.stockQuantity || 1, // Default to 1 if not provided
                categoryId: response.categoryId
            };

            this.logger.debug('Announce retrieved via microservice', {
                announceId: announceInfo.id,
                sellerId: announceInfo.sellerId,
                isAvailable: announceInfo.isAvailable
            });

            return announceInfo;

        } catch (error) {
            this.logger.error('Microservice error getting announce', error as Error, { announceId });
            return null;
        }
    }

    async isAnnounceAvailable(announceId: string): Promise<boolean> {
        try {
            this.logger.debug('Checking availability via microservice', { announceId });

            const response = await this.client
                .send('check_announce_availability', { announceId })
                .pipe(
                    timeout(3000),
                    catchError(error => {
                        this.logger.error('Microservice availability check failed', error, { announceId });
                        return of({ isAvailable: false });
                    })
                )
                .toPromise();

            const isAvailable = response?.isAvailable || false;

            this.logger.debug('Microservice availability result', {
                announceId,
                isAvailable
            });

            return isAvailable;

        } catch (error) {
            this.logger.error('Microservice error checking availability', error as Error, { announceId });
            return false;
        }
    }

    async getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]> {
        try {
            this.logger.debug('Requesting multiple announces via microservice', {
                announceIds,
                count: announceIds.length
            });

            const response = await this.client
                .send('get_multiple_announces', { announceIds })
                .pipe(
                    timeout(10000), // Plus de timeout pour batch
                    catchError(error => {
                        this.logger.error('Microservice batch request failed', error, { announceIds });
                        return of({ announces: [] });
                    })
                )
                .toPromise();

            if (!response?.announces || !Array.isArray(response.announces)) {
                this.logger.warn('Invalid microservice batch response', { announceIds });
                return [];
            }

            const announceInfos: AnnounceInfo[] = response.announces.map((announce: any) => ({
                id: announce.id,
                sellerId: announce.sellerId,
                title: announce.title,
                price: announce.price * 100, // Convert FCFA to cents
                isAvailable: announce.status === 'PUBLISHED' && announce.isAvailable,
                categoryId: announce.categoryId
            }));

            this.logger.debug('Microservice batch announces retrieved', {
                requestedCount: announceIds.length,
                foundCount: announceInfos.length
            });

            return announceInfos;

        } catch (error) {
            this.logger.error('Microservice error getting batch announces', error as Error, {
                announceIds,
                count: announceIds.length
            });
            return [];
        }
    }
}