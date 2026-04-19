/**
 * Convention de nommage des services d'appels externes :
 *
 * Fichier : {microservice}.{protocol}.service.ts
 * Classe  : {Microservice}{Protocol}Service
 *
 * Exemples :
 * - announce.http.service.ts     → AnnounceHttpService
 * - payment.kafka.service.ts     → PaymentKafkaService
 * - logistics.kafka.service.ts   → LogisticsKafkaService
 *
 * Protocoles supportés : http, kafka, mock, grpc, tcp, etc.
 */

/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument */
import { Inject, Injectable, HttpException, HttpStatus, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import {
  createSharedHttpClient,
  SharedHttpClient,
  SharedHttpError,
} from '@lebonplan/shared-http';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import { catchError, firstValueFrom, timeout } from 'rxjs';

// Interfaces pour typer les réponses HTTP
interface AnnouncementSeller {
  id: number;
  username: string;
  email: string;
  rate: number;
  rateCount: number;
  profilePicture?: string;
}

interface AnnouncementData {
  id: string;
  title: string;
  price: number;
  stockQuantity: number;
  categoryId: string;
  priceDisplayMode?: string;
  pricingRefs?: Array<Record<string, unknown>>;
  seller: AnnouncementSeller;
}

interface AnnouncementApiResponse {
  statusCode: number;
  message: string;
  data: AnnouncementData;
}

@Injectable()
export class AnnounceHttpService implements AnnounceService, OnModuleInit {
  private readonly announceServiceUrl: string;
  private readonly httpClient: SharedHttpClient;

  constructor(
    @Inject('ANNOUNCEMENTS_RPC_CLIENT') private readonly announcementsRpcClient: ClientKafka,
    private readonly logger: LoggerService
  ) {
    const announcementsServiceBaseUrl = (process.env.ANNOUNCEMENTS_SERVICE_BASE_URL || 'http://127.0.0.1:3003').replace(/\/+$/, '');
    const announcementsServiceUrlPrefix = (process.env.ANNOUNCEMENTS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
    this.announceServiceUrl = announcementsServiceUrlPrefix ? `${announcementsServiceBaseUrl}/${announcementsServiceUrlPrefix}` : announcementsServiceBaseUrl;
    this.httpClient = createSharedHttpClient({
      serviceName: 'escrow-sales-service',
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

  async onModuleInit(): Promise<void> {
    this.announcementsRpcClient.subscribeToResponseOf(KAFKA_RPC_PATTERNS['announcements-service'].DECREMENT_STOCK);
    await this.announcementsRpcClient.connect();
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
        stockQuantity: announcementData.stockQuantity,
        categoryId: announcementData.categoryId,
        priceDisplayMode: announcementData.priceDisplayMode,
        pricingRefs: Array.isArray(announcementData.pricingRefs)
          ? announcementData.pricingRefs
          : [],
      };

      this.logger.debug('Announce fetched via HTTP', {
        announceId: announceInfo.id,
        sellerId: announceInfo.sellerId,
        isAvailable: announceInfo.isAvailable,
      });

      return announceInfo;
    } catch (error) {
      this.logger.error('HTTP error fetching announce', error as Error, {
        announceId,
      });
      return null;
    }
  }

  async isAnnounceAvailable(announceId: string): Promise<boolean> {
    try {
      const response = await this.makeHttpRequest(`/announcements/${announceId}`);
      if (!response?.data) return false;

      // Vérifier la disponibilité basée sur stockQuantity
      const announcement = response.data;
      return announcement.stockQuantity > 0;
    } catch (error) {
      this.logger.error('HTTP error checking availability', error as Error, {
        announceId,
      });
      return false;
    }
  }

  async getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]> {
    try {
      this.logger.debug('Fetching multiple announces via HTTP', {
        announceIds,
        count: announceIds.length,
      });

      // Faire des requêtes parallèles pour chaque annonce
      const promises = announceIds.map(async announceId => {
        try {
          const response = await this.makeHttpRequest(`/announcements/${announceId}`);
          if (!response?.data) return null;

          const announcement = response.data;
          return {
            id: announcement.id,
            sellerId: announcement.seller.id.toString(),
            title: announcement.title,
            price: Math.round(announcement.price * 100),
            isAvailable: announcement.stockQuantity > 0,
            stockQuantity: announcement.stockQuantity,
            categoryId: announcement.categoryId,
            priceDisplayMode: announcement.priceDisplayMode,
            pricingRefs: Array.isArray(announcement.pricingRefs) ? announcement.pricingRefs : [],
          };
        } catch (error) {
          this.logger.warn('Failed to fetch individual announcement', {
            announceId,
            error,
          });
          return null;
        }
      });

      const results = await Promise.all(promises);
      const announceInfos = results.filter(
        (announce): announce is NonNullable<typeof announce> => announce !== null,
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

  async decrementStockBatch(items: Array<{ announceId: string; quantity: number }>): Promise<void> {
    await firstValueFrom(
      this.announcementsRpcClient
        .send(
          KAFKA_RPC_PATTERNS['announcements-service'].DECREMENT_STOCK,
          {
            items: items.map((item) => ({
              announcementId: item.announceId,
              quantity: item.quantity,
            })),
          },
        )
        .pipe(
          timeout(10000),
          catchError((error) => {
            this.logger.error('Announcement stock decrement Kafka RPC failed', error, {
              items,
            });
            throw error;
          }),
        ),
    );
  }

  private async makeHttpRequest(
    endpoint: string,
    options?: { method?: string; body?: any },
  ): Promise<AnnouncementApiResponse | null> {
    const method = (options?.method || 'GET') as 'GET' | 'POST';

    this.logger.debug('HTTP Request', {
      endpoint,
      method,
    });

    try {
      const data =
        method === 'POST'
          ? await this.httpClient.post<AnnouncementApiResponse>(endpoint, options?.body)
          : await this.httpClient.get<AnnouncementApiResponse>(endpoint);

      this.logger.debug('HTTP Response received', {
        endpoint,
        dataKeys: Object.keys(data?.data || {}),
      });

      return data;
    } catch (error) {
      if (error instanceof SharedHttpError && error.status === 404) {
        this.logger.debug('Announce not found', {
          endpoint,
          status: error.status,
        });
        return null;
      }

      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error('HTTP request error', error as Error, {
        endpoint,
        baseUrl: this.announceServiceUrl,
        method,
      });

      throw new HttpException(
        `HTTP request failed: ${(error as Error).message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
