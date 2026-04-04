import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';

@Injectable()
export class ActorOwnerResolutionService implements OnModuleInit {
  constructor(
    @Inject('LOGISTICS_RPC_CLIENT') private readonly logisticsClient: ClientKafka,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.logisticsClient.subscribeToResponseOf(
      KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_OWNER,
    );
    this.logisticsClient.subscribeToResponseOf(
      KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_RELAY_POINT,
    );
    this.logisticsClient.subscribeToResponseOf(
      KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_TRANSPORTER,
    );
    this.logisticsClient.subscribeToResponseOf(
      KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_RELAY_POINTS_BY_REPRESENTANT,
    );
    this.logisticsClient.subscribeToResponseOf(
      KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_TRANSPORTERS_BY_REPRESENTANT,
    );
    await this.logisticsClient.connect();
  }

  async resolveAgencyIdByOwnerId(ownerId: string): Promise<string | null> {
    const response = await firstValueFrom(
      this.logisticsClient
        .send<{ id: string | null }>(
          KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_OWNER,
          { ownerId },
        )
        .pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.error('Resolve agency by owner RPC failed', error, { ownerId });
            throw error;
          }),
        ),
    );
    return response.id ?? null;
  }

  async resolveAgencyIdByRelayPointId(relayPointId: string): Promise<string | null> {
    const response = await firstValueFrom(
      this.logisticsClient
        .send<{ agencyId: string | null }>(
          KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_RELAY_POINT,
          { relayPointId },
        )
        .pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.error('Resolve agency by relay point RPC failed', error, { relayPointId });
            throw error;
          }),
        ),
    );
    return response.agencyId ?? null;
  }

  async resolveAgencyIdByTransporterId(transporterId: string): Promise<string | null> {
    const response = await firstValueFrom(
      this.logisticsClient
        .send<{ agencyId: string | null }>(
          KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_AGENCY_BY_TRANSPORTER,
          { transporterId },
        )
        .pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.error('Resolve agency by transporter RPC failed', error, { transporterId });
            throw error;
          }),
        ),
    );
    return response.agencyId ?? null;
  }

  async resolveRelayPointIdsByRepresentantId(representantId: string): Promise<string[]> {
    const response = await firstValueFrom(
      this.logisticsClient
        .send<Array<{ id: string }>>(
          KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_RELAY_POINTS_BY_REPRESENTANT,
          { representantId },
        )
        .pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.error('Resolve relay points by representant RPC failed', error, {
              representantId,
            });
            throw error;
          }),
        ),
    );
    return response.map((item) => item.id);
  }

  async resolveTransporterIdsByRepresentantId(representantId: string): Promise<string[]> {
    const response = await firstValueFrom(
      this.logisticsClient
        .send<Array<{ id: string }>>(
          KAFKA_RPC_PATTERNS['logistics-service'].RESOLVE_TRANSPORTERS_BY_REPRESENTANT,
          { representantId },
        )
        .pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.error('Resolve transporters by representant RPC failed', error, {
              representantId,
            });
            throw error;
          }),
        ),
    );
    return response.map((item) => item.id);
  }
}
