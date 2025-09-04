import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../../repositories/repositories.module';
import { WebhookCaptureService } from './webhook-capture.service';
import { ConfigHierarchyService } from './config-hierarchy.service';
import { ServiceStatusService } from './service-status.service';
import { PhoneOperatorService } from './phone-operator.service';
import { CreatePaymentRequestUseCase } from '../use-cases/create-payment-request.use-case';

@Module({
  imports: [
    RepositoriesModule
  ],
  providers: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
    PhoneOperatorService,
    CreatePaymentRequestUseCase,
  ],
  exports: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
    PhoneOperatorService,
    CreatePaymentRequestUseCase,
  ],
})
export class ServicesModule {}