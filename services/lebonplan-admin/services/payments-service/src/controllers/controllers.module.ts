import { Module } from '@nestjs/common';
import { ServicesModule } from '../application/services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { WebhooksController } from './webhooks.controller';
import { SettingsController } from './settings.controller';

@Module({
  imports: [ServicesModule, RepositoriesModule],
  controllers: [
    WebhooksController,
    SettingsController,
  ],
})
export class ControllersModule {}