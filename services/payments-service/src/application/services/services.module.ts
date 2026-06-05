import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventSourcingModule } from '@ocoda/event-sourcing';
import { PostgresEventStore } from '@ocoda/event-sourcing-postgres';
import { RepositoriesModule } from '../../repositories/repositories.module';
import { WalletEventRepository } from '../../repositories/wallet-event.repository';
import { WebhookCaptureService } from './webhook-capture.service';
import { ConfigHierarchyService } from './config-hierarchy.service';
import { ServiceStatusService } from './service-status.service';
import { PhoneOperatorService } from './phone-operator.service';
import { CreatePaymentRequestUseCase } from '../use-cases/create-payment-request.use-case';
import { WalletPaymentService } from './wallet-payment.service';
import { PricingRulesValidatorService } from './pricing-rules-validator.service';
import { PricingVersionService } from './pricing-version.service';
import { PricingDefaultsService } from './pricing-defaults.service';
import { GetWalletUseCase } from '../use-cases/get-wallet.use-case';
import { GetTransactionsUseCase } from '../use-cases/get-transactions.use-case';
import { RequestCashoutUseCase } from '../use-cases/request-cashout.use-case';
import { ActorOwnerResolutionService } from './actor-owner-resolution.service';
import { PaymentTimeoutScheduler } from './payment-timeout.scheduler';
import { PaymentStatusCheckScheduler } from './payment-status-check.scheduler';
import {
  CashoutDebitedFinancialEvent,
  CashoutFeeDebitedFinancialEvent,
  CashoutFeeReversedFinancialEvent,
  CashoutReversedFinancialEvent,
  WalletCreditedFinancialEvent,
  WalletDebitedFinancialEvent,
  WalletPendingCreditReleasedFinancialEvent,
  WalletTransactionRecordedFinancialEvent,
  WalletTransactionStatusUpdatedFinancialEvent,
} from '../../domain/events/financial-events';
import { WalletProjectionsSubscriber } from '../subscribers/wallet-projections.subscriber';
import { KafkaModule } from '@lebonplan/shared-kafka';

@Module({
  imports: [
    RepositoriesModule,
    KafkaModule.forClients({
      config: {
        clientId: process.env.KAFKA_CLIENT_ID || 'payments-service',
        brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
        groupId: process.env.KAFKA_GROUP_ID || 'payments-group',
      },
      clients: [{ name: 'LOGISTICS_RPC_CLIENT', suffix: 'logistics-rpc' }],
    }),
    EventSourcingModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const connectionString = configService.get<string>('POSTGRES_DATABASE_URL');
        if (!connectionString) {
          throw new Error('POSTGRES_DATABASE_URL is required for event sourcing');
        }

        return {
          events: [
            CashoutDebitedFinancialEvent,
            CashoutFeeDebitedFinancialEvent,
            CashoutReversedFinancialEvent,
            CashoutFeeReversedFinancialEvent,
            WalletCreditedFinancialEvent,
            WalletDebitedFinancialEvent,
            WalletPendingCreditReleasedFinancialEvent,
            WalletTransactionRecordedFinancialEvent,
            WalletTransactionStatusUpdatedFinancialEvent,
          ],
          eventStore: {
            driver: PostgresEventStore,
            connectionString,
            useDefaultPool: true,
          },
        };
      },
    }),
  ],
  providers: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
    PhoneOperatorService,
    CreatePaymentRequestUseCase,
    WalletPaymentService,
    PricingRulesValidatorService,
    PricingVersionService,
    PricingDefaultsService,
    ActorOwnerResolutionService,
    PaymentTimeoutScheduler,
    PaymentStatusCheckScheduler,
    WalletEventRepository,
    WalletProjectionsSubscriber,
    GetWalletUseCase,
    GetTransactionsUseCase,
    RequestCashoutUseCase,
  ],
  exports: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
    PhoneOperatorService,
    CreatePaymentRequestUseCase,
    WalletPaymentService,
    PricingRulesValidatorService,
    PricingVersionService,
    PricingDefaultsService,
    ActorOwnerResolutionService,
    PaymentTimeoutScheduler,
    PaymentStatusCheckScheduler,
    WalletEventRepository,
    GetWalletUseCase,
    GetTransactionsUseCase,
    RequestCashoutUseCase,
  ],
})
export class ServicesModule {}
