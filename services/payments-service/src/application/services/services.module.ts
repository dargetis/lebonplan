import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../../repositories/repositories.module';
import { WebhookCaptureService } from './webhook-capture.service';
import { ConfigHierarchyService } from './config-hierarchy.service';
import { ServiceStatusService } from './service-status.service';
import { PhoneOperatorService } from './phone-operator.service';
import { CreatePaymentRequestUseCase } from '../use-cases/create-payment-request.use-case';
import { PricingRulesValidatorService } from './pricing-rules-validator.service';
import { PricingVersionService } from './pricing-version.service';
import { PricingDefaultsService } from './pricing-defaults.service';

@Module({
  imports: [RepositoriesModule],
  providers: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
    PhoneOperatorService,
    CreatePaymentRequestUseCase,
    PricingRulesValidatorService,
    PricingVersionService,
    PricingDefaultsService,
  ],
  exports: [
    WebhookCaptureService,
    ConfigHierarchyService,
    ServiceStatusService,
    PhoneOperatorService,
    CreatePaymentRequestUseCase,
    PricingRulesValidatorService,
    PricingVersionService,
    PricingDefaultsService,
  ],
})
export class ServicesModule {}
