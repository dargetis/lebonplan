import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import {
  CalculatedRoutesResponse,
  LogisticsService,
} from '../../application/ports/logistics.service';

@Injectable()
export class LogisticsKafkaService implements LogisticsService, OnModuleInit {
  constructor(
    @Inject('LOGISTICS_RPC_CLIENT') private readonly client: ClientKafka,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.client.subscribeToResponseOf(KAFKA_RPC_PATTERNS['logistics-service'].GET_CALCULATED_ROUTES);
    this.client.subscribeToResponseOf(KAFKA_RPC_PATTERNS['logistics-service'].CALCULATE_LOGISTICS_COST);
    await this.client.connect();
  }

  async getCalculatedRoutes(calculatedRoutesId: string): Promise<CalculatedRoutesResponse> {
    return firstValueFrom(
      this.client
        .send<CalculatedRoutesResponse>(
          KAFKA_RPC_PATTERNS['logistics-service'].GET_CALCULATED_ROUTES,
          { calculatedRoutesId },
        )
        .pipe(
          timeout(10000),
          catchError((error) => {
            this.logger.error('Get calculated routes Kafka RPC failed', error, {
              calculatedRoutesId,
            });
            throw error;
          }),
        ),
    );
  }

  async calculateLogisticsCost(
    calculatedRoutesId: string,
    selectedRoutes: Array<{ sellerId: string; depositCity: string; routeId: string }>,
  ): Promise<number> {
    const response = await firstValueFrom(
      this.client
        .send<{ totalLogisticsCost: number }>(
          KAFKA_RPC_PATTERNS['logistics-service'].CALCULATE_LOGISTICS_COST,
          { calculatedRoutesId, selectedRoutes },
        )
        .pipe(
          timeout(10000),
          catchError((error) => {
            this.logger.error('Calculate logistics cost Kafka RPC failed', error, {
              calculatedRoutesId,
              selectedRoutes,
            });
            throw error;
          }),
        ),
    );

    return response.totalLogisticsCost;
  }
}
