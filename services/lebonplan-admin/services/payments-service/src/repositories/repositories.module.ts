import { Module } from '@nestjs/common';
import { WebhookRepositoryService } from './webhook.repository';
import { SettingsRepositoryService } from './settings.repository';

@Module({
  providers: [
    WebhookRepositoryService,
    SettingsRepositoryService,
  ],
  exports: [
    WebhookRepositoryService,
    SettingsRepositoryService,
  ],
})
export class RepositoriesModule {}