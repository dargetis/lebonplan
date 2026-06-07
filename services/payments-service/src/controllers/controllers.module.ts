import { Module } from '@nestjs/common';
import { ServicesModule } from '../application/services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { SharedModule } from '../modules/shared.module';
import { WebhooksController } from './webhooks.controller';
import { SettingsController } from './settings.controller';
import { PaymentsAdminController } from './payments-admin.controller';
import { PaymentsController } from './payments.controller';
import { DashboardController } from './dashboard.controller';
import { PricingController } from './pricing.controller';
import { GetPaymentsUseCase } from '../application/use-cases/get-payments.use-case';
import { UpdatePaymentStatusUseCase } from '../application/use-cases/update-payment-status.use-case';
import { WalletsController } from './wallets.controller';
import { FinancialEventsController } from './financial-events.controller';
import { PromotionsEventsController } from './promotions-events.controller';
import { PromotionsPublicController } from './promotions-public.controller';

@Module({
  imports: [SharedModule, ServicesModule, RepositoriesModule],
  controllers: [
    WebhooksController,
    SettingsController,
    PaymentsAdminController,
    PaymentsController,
    DashboardController,
    PricingController,
    WalletsController,
    FinancialEventsController,
    PromotionsEventsController,
    PromotionsPublicController,
  ],
  providers: [GetPaymentsUseCase, UpdatePaymentStatusUseCase],
})
export class ControllersModule {}
