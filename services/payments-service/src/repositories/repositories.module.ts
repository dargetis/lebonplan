import { Module } from '@nestjs/common';
import { WebhookRepositoryService } from './webhook.repository';
import { SettingsRepositoryService } from './settings.repository';
import { PaymentRepository } from './payment.repository';
import { PricingVersionRepository } from './pricing-version.repository';

@Module({
  providers: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
    PricingVersionRepository,
  ],
  exports: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
    PricingVersionRepository,
  ],
})
export class RepositoriesModule {}
