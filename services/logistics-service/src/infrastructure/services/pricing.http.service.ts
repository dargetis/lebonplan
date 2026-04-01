import { Injectable } from '@nestjs/common';
import {
  createSharedHttpClient,
  SharedHttpClient,
  SharedHttpError,
} from '@lebonplan/shared-http';
import {
  PricingResolveManyRequest,
  PricingResolveManyResponse,
  PricingRevisionDetail,
} from '@lebonplan/shared-pricing';

type FindAgencyRoutePricingsRequest = {
  routeKey: string;
  agencyIds: string[];
};

@Injectable()
export class PricingHttpService {
  private readonly baseUrl: string;
  private readonly client: SharedHttpClient;

  constructor() {
    const paymentsBase = (process.env.PAYMENTS_SERVICE_BASE_URL || 'http://127.0.0.1:3006').replace(/\/+$/, '');
    const paymentsPrefix = (process.env.PAYMENTS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
    this.baseUrl = paymentsPrefix ? `${paymentsBase}/${paymentsPrefix}` : paymentsBase;

    this.client = createSharedHttpClient({
      serviceName: 'logistics-service',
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
    });
  }

  async resolveMany(body: PricingResolveManyRequest): Promise<PricingResolveManyResponse> {
    try {
      return await this.client.post<PricingResolveManyResponse>('/pricing/resolve', body);
    } catch (error) {
      if (error instanceof SharedHttpError && error.status === 404) {
        throw new Error('pricing catalog endpoint not found');
      }
      throw error;
    }
  }

  async findAgencyRoutePricings(
    body: FindAgencyRoutePricingsRequest,
  ): Promise<PricingRevisionDetail[]> {
    try {
      return await this.client.post<PricingRevisionDetail[]>('/pricing/agency-route/search', body);
    } catch (error) {
      if (error instanceof SharedHttpError && error.status === 404) {
        throw new Error('pricing agency route search endpoint not found');
      }
      throw error;
    }
  }
}
