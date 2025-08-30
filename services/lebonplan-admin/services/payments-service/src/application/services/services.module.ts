import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../../repositories/repositories.module';
import { WebhookCaptureService } from './webhook-capture.service';
import { ConfigHierarchyService } from './config-hierarchy.service';

@Module({
  imports: [RepositoriesModule],
  providers: [
    WebhookCaptureService,
    ConfigHierarchyService,
  ],
  exports: [
    WebhookCaptureService,
    ConfigHierarchyService,
  ],
})
export class ServicesModule {}