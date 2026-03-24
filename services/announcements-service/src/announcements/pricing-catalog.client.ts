import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type {
  PricingResolveManyRequest,
  PricingResolveManyResponse,
} from '@lebonplan/shared-pricing';

@Injectable()
export class PricingCatalogClient {
  private readonly logger = new Logger(PricingCatalogClient.name);
  private readonly baseUrl: string;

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
  }

  async resolveMany(body: PricingResolveManyRequest): Promise<PricingResolveManyResponse> {
    return this.fetchJson<PricingResolveManyResponse>('/pricing/resolve', {
      method: 'POST',
      body,
    });
  }

  private async fetchJson<T>(
    path: string,
    options: {
      method: 'GET' | 'POST';
      body?: unknown;
    },
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;

    try {
      const response = await fetch(url, {
        method: options.method,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Service-Name': 'announcements-service',
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        const body = await response.text();
        this.logger.error(`Pricing catalog request failed: ${response.status} ${body}`);

        if (response.status === 404) {
          throw new NotFoundException(`Pricing catalog resource not found at ${path}`);
        }

        throw new ServiceUnavailableException(
          `Pricing catalog request failed with status ${response.status}`,
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ServiceUnavailableException) {
        throw error;
      }

      this.logger.error(`Pricing catalog unreachable for ${path}`, error as Error);
      throw new ServiceUnavailableException('Pricing catalog is unreachable');
    }
  }
}
