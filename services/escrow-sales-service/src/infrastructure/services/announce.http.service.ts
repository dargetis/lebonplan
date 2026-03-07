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

/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument */
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';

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
  seller: AnnouncementSeller;
}

interface AnnouncementApiResponse {
  statusCode: number;
  message: string;
  data: AnnouncementData;
}

@Injectable()
export class AnnounceHttpService implements AnnounceService {
  private readonly announceServiceUrl: string;

  constructor(private readonly logger: LoggerService) {
    const announcementsServiceBaseUrl = (process.env.ANNOUNCEMENTS_SERVICE_BASE_URL || 'http://127.0.0.1:3003').replace(/\/+$/, '');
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
        stockQuantity: announcementData.stockQuantity,
        categoryId: announcementData.categoryId,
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

  // Real HTTP implementation using fetch
  private async makeHttpRequest(
    endpoint: string,
    options?: { method?: string; body?: any },
  ): Promise<AnnouncementApiResponse | null> {
    const url = `${this.announceServiceUrl}${endpoint}`;
    const method = options?.method || 'GET';

    this.logger.debug('HTTP Request', {
      endpoint,
      url,
      method,
    });

    try {
      const requestOptions: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      };

      if (options?.body) {
        requestOptions.body = JSON.stringify(options.body);
      }

      const response = await fetch(url, requestOptions);

      if (!response.ok) {
        if (response.status === 404) {
          this.logger.debug('Announce not found', {
            endpoint,
            status: response.status,
          });
          return null;
        }

        this.logger.error(
          'HTTP request failed',
          new Error(`HTTP ${response.status}: ${response.statusText}`),
          {
            endpoint,
            status: response.status,
            statusText: response.statusText,
          },
        );

        throw new HttpException(
          `HTTP request failed: ${response.status} ${response.statusText}`,
          response.status,
        );
      }

      const data = (await response.json()) as AnnouncementApiResponse;

      this.logger.debug('HTTP Response received', {
        endpoint,
        status: response.status,
        dataKeys: Object.keys(data?.data || {}),
      });

      return data;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error('HTTP request error', error as Error, {
        endpoint,
        url,
        method,
      });

      throw new HttpException(
        `HTTP request failed: ${(error as Error).message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
