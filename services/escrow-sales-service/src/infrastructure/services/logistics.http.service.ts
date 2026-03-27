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
 * - logistics.http.service.ts    → LogisticsHttpService
 * 
 * Protocoles supportés : http, kafka, mock, grpc, tcp, etc.
 */

import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import {
    createSharedHttpClient,
    SharedHttpClient,
    SharedHttpError,
} from '@lebonplan/shared-http';
import { LoggerService } from '@lebonplan/shared-logging';
import {
    LogisticsService,
    CalculatedRoutesResponse,
} from '../../application/ports/logistics.service';

@Injectable()
export class LogisticsHttpService implements LogisticsService {
    private readonly baseUrl: string;
    private readonly httpClient: SharedHttpClient;

    constructor(private readonly logger: LoggerService) {
        const logisticsServiceBaseUrl = (process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005').replace(/\/+$/, '');
        const logisticsServiceUrlPrefix = (process.env.LOGISTICS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
        this.baseUrl = logisticsServiceUrlPrefix ? `${logisticsServiceBaseUrl}/${logisticsServiceUrlPrefix}` : logisticsServiceBaseUrl;
        this.httpClient = createSharedHttpClient({
            serviceName: 'escrow-sales-service',
            baseUrl: this.baseUrl,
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

    async getCalculatedRoutes(calculatedRoutesId: string): Promise<CalculatedRoutesResponse> {
        this.logger.info('Getting calculated routes via HTTP', {
            calculatedRoutesId,
            baseUrl: this.baseUrl,
        });

        try {
            return await this.httpClient.get<CalculatedRoutesResponse>(
                `/delivery/routes/${calculatedRoutesId}`,
            );
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            if (error instanceof SharedHttpError && error.status === 404) {
                this.logger.warn('Calculated routes not found', {
                    calculatedRoutesId,
                    status: error.status,
                });
                throw new HttpException(
                    `Calculated routes ${calculatedRoutesId} not found`,
                    HttpStatus.NOT_FOUND,
                );
            }

            if (error instanceof SharedHttpError && error.status === 410) {
                this.logger.warn('Calculated routes expired', {
                    calculatedRoutesId,
                    status: error.status,
                });
                throw new HttpException(
                    `Calculated routes ${calculatedRoutesId} has expired`,
                    HttpStatus.GONE,
                );
            }

            if (error instanceof SharedHttpError && error.status === undefined) {
                this.logger.error('Request timeout getting calculated routes', error, {
                    calculatedRoutesId,
                });
                throw new HttpException(
                    'Request timeout getting calculated routes',
                    HttpStatus.REQUEST_TIMEOUT,
                );
            }

            this.logger.error('HTTP error getting calculated routes', error as Error, {
                calculatedRoutesId,
                baseUrl: this.baseUrl,
            });
            throw new HttpException(
                'Failed to get calculated routes',
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    async calculateLogisticsCost(
        calculatedRoutesId: string,
        selectedRoutes: Array<{ sellerId: string; routeId: string }>
    ): Promise<number> {
        this.logger.info('Calculating logistics cost via HTTP', {
            calculatedRoutesId,
            selectedRoutes,
            baseUrl: this.baseUrl,
        });

        try {
            const data = await this.httpClient.post<{ totalLogisticsCost: number }>(
                '/delivery/routes/calculate-cost',
                {
                    calculatedRoutesId,
                    selectedRoutes,
                },
            );
            return data.totalLogisticsCost;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            if (error instanceof SharedHttpError && error.status === 404) {
                this.logger.warn('Calculated routes not found for cost calculation', {
                    calculatedRoutesId,
                    status: error.status,
                });
                throw new HttpException(
                    `Calculated routes ${calculatedRoutesId} not found`,
                    HttpStatus.NOT_FOUND,
                );
            }

            if (error instanceof SharedHttpError && error.status === 400) {
                const message =
                    typeof error.details === 'object' &&
                    error.details !== null &&
                    'message' in error.details
                        ? String((error.details as { message?: unknown }).message ?? '')
                        : 'Invalid request for cost calculation';

                this.logger.warn('Invalid request for cost calculation', {
                    calculatedRoutesId,
                    selectedRoutes,
                    status: error.status,
                    errorDetails: error.details,
                });
                throw new HttpException(message, HttpStatus.BAD_REQUEST);
            }

            if (error instanceof SharedHttpError && error.status === undefined) {
                this.logger.error('Request timeout calculating logistics cost', error, {
                    calculatedRoutesId,
                });
                throw new HttpException(
                    'Request timeout calculating logistics cost',
                    HttpStatus.REQUEST_TIMEOUT,
                );
            }

            this.logger.error('HTTP error calculating logistics cost', error as Error, {
                calculatedRoutesId,
                selectedRoutes,
                baseUrl: this.baseUrl,
            });
            throw new HttpException(
                'Failed to calculate logistics cost',
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}
