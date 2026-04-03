import { Module } from '@nestjs/common';
import { ServicesModule } from '../application/services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { SharedModule } from '../modules/shared.module';
import { WebhooksController } from './webhooks.controller';
import { SettingsController } from './settings.controller';
import { PaymentRequestsController } from './payment-requests.controller';
import { PaymentsController } from './payments.controller';
import { PaymentsAdminController } from './payments-admin.controller';
import { DashboardController } from './dashboard.controller';
import { PricingController } from './pricing.controller';
import { GetPaymentsUseCase } from '../application/use-cases/get-payments.use-case';
import { UpdatePaymentStatusUseCase } from '../application/use-cases/update-payment-status.use-case';
import { WalletsController } from './wallets.controller';
import { FinancialEventsController } from './financial-events.controller';

@Module({
  imports: [SharedModule, ServicesModule, RepositoriesModule],
  controllers: [
    WebhooksController,
    SettingsController,
    PaymentRequestsController,
    PaymentsController,
    PaymentsAdminController,
    DashboardController,
    PricingController,
    WalletsController,
    FinancialEventsController,
  ],
  providers: [GetPaymentsUseCase, UpdatePaymentStatusUseCase],
})
export class ControllersModule {}
