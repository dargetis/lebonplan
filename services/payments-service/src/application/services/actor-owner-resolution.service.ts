import { Injectable } from '@nestjs/common';
import { createSharedHttpClient, SharedHttpClient } from '@lebonplan/shared-http';
import { LoggerService } from '@lebonplan/shared-logging';

@Injectable()
export class ActorOwnerResolutionService {
  private readonly logisticsClient: SharedHttpClient;

  constructor(private readonly logger: LoggerService) {
    const logisticsServiceBaseUrl = (
      process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005'
    ).replace(/\/+$/, '');
    const logisticsServiceUrlPrefix = (process.env.LOGISTICS_SERVICE_URL_PREFIX || '').replace(
      /^\/+|\/+$/g,
      '',
    );
    const baseUrl = logisticsServiceUrlPrefix
      ? `${logisticsServiceBaseUrl}/${logisticsServiceUrlPrefix}`
      : logisticsServiceBaseUrl;

    this.logisticsClient = createSharedHttpClient({
      serviceName: 'payments-service',
      baseUrl,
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
        debug: (message, meta) => this.logger.debug(message, meta),
        info: (message, meta) => this.logger.info(message, meta),
        warn: (message, meta) => this.logger.warn(message, meta),
        error: (message, error, meta) => this.logger.error(message, error, meta),
      },
    });
  }

  async resolveAgencyIdByOwnerId(ownerId: string): Promise<string | null> {
    const response = await this.logisticsClient.get<{ id: string | null }>(
      `/agencies/internal/by-owner/${ownerId}`,
    );
    return response.id ?? null;
  }

  async resolveAgencyIdByRelayPointId(relayPointId: string): Promise<string | null> {
    const response = await this.logisticsClient.get<{ agencyId: string | null }>(
      `/agencies/internal/by-relay-point/${relayPointId}`,
    );
    return response.agencyId ?? null;
  }

  async resolveAgencyIdByTransporterId(transporterId: string): Promise<string | null> {
    const response = await this.logisticsClient.get<{ agencyId: string | null }>(
      `/agencies/internal/by-transporter/${transporterId}`,
    );
    return response.agencyId ?? null;
  }

  async resolveRelayPointIdsByRepresentantId(representantId: string): Promise<string[]> {
    const response = await this.logisticsClient.get<Array<{ id: string }>>(
      `/relay-points/internal/by-representant/${representantId}`,
    );
    return response.map((item) => item.id);
  }

  async resolveTransporterIdsByRepresentantId(representantId: string): Promise<string[]> {
    const response = await this.logisticsClient.get<Array<{ id: string }>>(
      `/transporters/internal/by-representant/${representantId}`,
    );
    return response.map((item) => item.id);
  }
}
