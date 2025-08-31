import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../../repositories/repositories.module';
import { WebhookCaptureService } from './webhook-capture.service';
import { ConfigHierarchyService } from './config-hierarchy.service';
import { ServiceStatusService } from './service-status.service';

@Module({
  imports: [RepositoriesModule],
  providers: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
  ],
  exports: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
  ],
})
export class ServicesModule {}