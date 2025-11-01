import { Module } from '@nestjs/common';
import { ServicesModule } from '../application/services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { WebhooksController } from './webhooks.controller';
import { SettingsController } from './settings.controller';
import { PaymentRequestsController } from './payment-requests.controller';

@Module({
  imports: [ServicesModule, RepositoriesModule],
  controllers: [
    WebhooksController,
    SettingsController,
    PaymentRequestsController,
  ],
})
export class ControllersModule {}