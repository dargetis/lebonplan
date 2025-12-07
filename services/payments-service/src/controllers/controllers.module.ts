import { Module } from '@nestjs/common';
import { ServicesModule } from '../application/services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { WebhooksController } from './webhooks.controller';
import { SettingsController } from './settings.controller';
import { PaymentRequestsController } from './payment-requests.controller';
import { PaymentsController } from './payments.controller';
import { PaymentsAdminController } from './payments-admin.controller';
import { GetPaymentsUseCase } from '../application/use-cases/get-payments.use-case';

@Module({
  imports: [ServicesModule, RepositoriesModule],
  controllers: [
    WebhooksController,
    SettingsController,
    PaymentRequestsController,
    PaymentsController,
    PaymentsAdminController,
  ],
  providers: [GetPaymentsUseCase],
})
export class ControllersModule { }