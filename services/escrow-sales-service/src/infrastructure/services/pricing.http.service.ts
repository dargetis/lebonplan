import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import {
  createSharedHttpClient,
  SharedHttpClient,
  SharedHttpError,
} from '@lebonplan/shared-http';
import type {
  PricingResolveManyRequest,
  PricingResolveManyResponse,
} from '@lebonplan/shared-pricing';

@Injectable()
export class PricingHttpService {
  private readonly logger = new Logger(PricingHttpService.name);
  private readonly baseUrl: string;
  private readonly client: SharedHttpClient;

  constructor() {
    const paymentsServiceBaseUrl = (
      process.env.PAYMENTS_SERVICE_BASE_URL || 'http://127.0.0.1:3006'
    ).replace(/\/+$/, '');
    const paymentsServiceUrlPrefix = (
      process.env.PAYMENTS_SERVICE_URL_PREFIX || ''
    ).replace(/^\/+|\/+$/g, '');

    this.baseUrl = paymentsServiceUrlPrefix
      ? `${paymentsServiceBaseUrl}/${paymentsServiceUrlPrefix}`
      : paymentsServiceBaseUrl;

    this.client = createSharedHttpClient({
      serviceName: 'escrow-sales-service',
      baseUrl: this.baseUrl,
      timeoutMs: 5000,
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
        debug: (message, meta) => this.logger.debug(`${message} ${JSON.stringify(meta ?? {})}`),
        info: (message, meta) => this.logger.log(`${message} ${JSON.stringify(meta ?? {})}`),
        warn: (message, meta) => this.logger.warn(`${message} ${JSON.stringify(meta ?? {})}`),
        error: (message, error, meta) =>
          this.logger.error(`${message} ${JSON.stringify(meta ?? {})}`, error?.stack),
      },
    });
  }

  async resolveMany(body: PricingResolveManyRequest): Promise<PricingResolveManyResponse> {
    return this.fetchJson<PricingResolveManyResponse>('/pricing/resolve', body);
  }

  private async fetchJson<T>(path: string, body?: unknown): Promise<T> {
    try {
      return await this.client.post<T>(path, body);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ServiceUnavailableException) {
        throw error;
      }

      if (error instanceof SharedHttpError) {
        if (error.status === 404) {
          throw new NotFoundException(`Pricing catalog resource not found at ${path}`);
        }

        this.logger.error(
          `Pricing catalog request failed for ${path}`,
          typeof error.details === 'string' ? error.details : undefined,
        );
        throw new ServiceUnavailableException(
          `Pricing catalog request failed with status ${error.status ?? 'unknown'}`,
        );
      }

      this.logger.error(`Pricing catalog unreachable for ${path}`, error as Error);
      throw new ServiceUnavailableException('Pricing catalog is unreachable');
    }
  }
}
