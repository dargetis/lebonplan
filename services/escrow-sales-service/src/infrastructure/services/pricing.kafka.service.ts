import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import type {
  PricingResolveManyRequest,
  PricingResolveManyResponse,
} from '@lebonplan/shared-pricing';

@Injectable()
export class PricingKafkaService implements OnModuleInit {
  constructor(
    @Inject('PAYMENTS_RPC_CLIENT') private readonly client: ClientKafka,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.client.subscribeToResponseOf(KAFKA_RPC_PATTERNS['payments-service'].RESOLVE_PRICING);
    await this.client.connect();
  }

  async resolveMany(body: PricingResolveManyRequest): Promise<PricingResolveManyResponse> {
    return firstValueFrom(
      this.client
        .send<PricingResolveManyResponse>(
          KAFKA_RPC_PATTERNS['payments-service'].RESOLVE_PRICING,
          body,
        )
        .pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.error('Pricing resolve Kafka RPC failed', error);
            throw error;
          }),
        ),
    );
  }
}
