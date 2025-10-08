import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../repositories/repositories.module';
import { SharedModule } from '../modules/shared.module';
import { PackageService } from './package.service';
import { DeliveryService } from './delivery.service';
import { QRCodeService } from './qrcode.service';
import { TrackingService } from './tracking.service';
import { RelayPointService } from './relay-point.service';
import { StepManagementService } from './step-management.service';
import { BusinessCapabilitiesService } from './business-capabilities.service';
import { OwnershipValidationService } from './ownership-validation.service';
import { DeliveryActorResolutionService } from './delivery-actor-resolution.service';
import { StepValidationService } from './step-validation.service';

@Module({
  imports: [RepositoriesModule, SharedModule],
  providers: [
    PackageService,
    DeliveryService,
    QRCodeService,
    TrackingService,
    RelayPointService,
    StepManagementService,
    BusinessCapabilitiesService,
    OwnershipValidationService,
    DeliveryActorResolutionService,
    StepValidationService,
  ],
  exports: [
    PackageService,
    DeliveryService,
    QRCodeService,
    TrackingService,
    RelayPointService,
    StepManagementService,
    BusinessCapabilitiesService,
    OwnershipValidationService,
    DeliveryActorResolutionService,
    StepValidationService,
  ],
})
export class ServicesModule {}