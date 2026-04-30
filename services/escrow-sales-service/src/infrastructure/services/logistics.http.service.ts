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
import { LoggerService } from '@lebonplan/shared-logging';
import {
    LogisticsService,
    CalculatedRoutesResponse,
} from '../../application/ports/logistics.service';

@Injectable()
export class LogisticsHttpService implements LogisticsService {
    private readonly baseUrl: string;

    constructor(private readonly logger: LoggerService) {
        const logisticsServiceBaseUrl = (process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005').replace(/\/+$/, '');
        const logisticsServiceUrlPrefix = (process.env.LOGISTICS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
        this.baseUrl = logisticsServiceUrlPrefix ? `${logisticsServiceBaseUrl}/${logisticsServiceUrlPrefix}` : logisticsServiceBaseUrl;
    }

    async getCalculatedRoutes(calculatedRoutesId: string): Promise<CalculatedRoutesResponse> {
        this.logger.info('Getting calculated routes via HTTP', {
            calculatedRoutesId,
            baseUrl: this.baseUrl,
        });

        try {
            const url = `${this.baseUrl}/delivery/routes/${calculatedRoutesId}`;
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                signal: AbortSignal.timeout(10000), // 10 second timeout
            });

            if (!response.ok) {
                if (response.status === 404) {
                    this.logger.warn('Calculated routes not found', {
                        calculatedRoutesId,
                        status: response.status,
                    });
                    throw new HttpException(
                        `Calculated routes ${calculatedRoutesId} not found`,
                        HttpStatus.NOT_FOUND
                    );
                }

                if (response.status === 410) {
                    this.logger.warn('Calculated routes expired', {
                        calculatedRoutesId,
                        status: response.status,
                    });
                    throw new HttpException(
                        `Calculated routes ${calculatedRoutesId} has expired`,
                        HttpStatus.GONE
                    );
                }

                this.logger.error(
                    'Failed to get calculated routes',
                    new Error(`HTTP ${response.status}: ${response.statusText}`),
                    {
                        calculatedRoutesId,
                        status: response.status,
                        statusText: response.statusText,
                    }
                );
                throw new HttpException(
                    `Failed to get calculated routes: ${response.statusText}`,
                    HttpStatus.INTERNAL_SERVER_ERROR
                );
            }

            const data = await response.json();
            return data;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            if (error instanceof Error && error.name === 'AbortError') {
                this.logger.error('Request timeout getting calculated routes', error, {
                    calculatedRoutesId,
                });
                throw new HttpException(
                    'Request timeout getting calculated routes',
                    HttpStatus.REQUEST_TIMEOUT
                );
            }

            this.logger.error('HTTP error getting calculated routes', error as Error, {
                calculatedRoutesId,
                baseUrl: this.baseUrl,
            });
            throw new HttpException(
                'Failed to get calculated routes',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    async calculateLogisticsCost(
        calculatedRoutesId: string,
        selectedRouteIds: Record<string, string>
    ): Promise<number> {
        this.logger.info('Calculating logistics cost via HTTP', {
            calculatedRoutesId,
            selectedRouteIds,
            baseUrl: this.baseUrl,
        });

        try {
            const url = `${this.baseUrl}/delivery/routes/calculate-cost`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    calculatedRoutesId,
                    selectedRouteIds,
                }),
                signal: AbortSignal.timeout(10000), // 10 second timeout
            });

            if (!response.ok) {
                if (response.status === 404) {
                    this.logger.warn('Calculated routes not found for cost calculation', {
                        calculatedRoutesId,
                        status: response.status,
                    });
                    throw new HttpException(
                        `Calculated routes ${calculatedRoutesId} not found`,
                        HttpStatus.NOT_FOUND
                    );
                }

                if (response.status === 400) {
                    const errorData = await response.json().catch(() => ({}));
                    this.logger.warn('Invalid request for cost calculation', {
                        calculatedRoutesId,
                        selectedRouteIds,
                        status: response.status,
                        error: errorData,
                    });
                    throw new HttpException(
                        errorData.message || 'Invalid request for cost calculation',
                        HttpStatus.BAD_REQUEST
                    );
                }

                this.logger.error(
                    'Failed to calculate logistics cost',
                    new Error(`HTTP ${response.status}: ${response.statusText}`),
                    {
                        calculatedRoutesId,
                        status: response.status,
                        statusText: response.statusText,
                    }
                );
                throw new HttpException(
                    `Failed to calculate logistics cost: ${response.statusText}`,
                    HttpStatus.INTERNAL_SERVER_ERROR
                );
            }

            const data = await response.json();
            return data.totalLogisticsCost;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            if (error instanceof Error && error.name === 'AbortError') {
                this.logger.error('Request timeout calculating logistics cost', error, {
                    calculatedRoutesId,
                });
                throw new HttpException(
                    'Request timeout calculating logistics cost',
                    HttpStatus.REQUEST_TIMEOUT
                );
            }

            this.logger.error('HTTP error calculating logistics cost', error as Error, {
                calculatedRoutesId,
                selectedRouteIds,
                baseUrl: this.baseUrl,
            });
            throw new HttpException(
                'Failed to calculate logistics cost',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}
