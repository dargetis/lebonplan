import { Module } from '@nestjs/common';
import { WebhookRepositoryService } from './webhook.repository';
import { SettingsRepositoryService } from './settings.repository';
import { PaymentRepository } from './payment.repository';

@Module({
  providers: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
  ],
  exports: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
  ],
})
export class RepositoriesModule {}