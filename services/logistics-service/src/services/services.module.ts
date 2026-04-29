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
import { ConfigHierarchyService } from './config-hierarchy.service';
import { GeocodingService } from './geocoding.service';
import { DistanceService } from './distance.service';
import { DeliveryPricingService } from './delivery-pricing.service';
import { TransporterService } from './transporter.service';
import { AgencyService } from './agency.service';
import { AddressService } from './address.service';
import { CalculatedRoutesCleanupScheduler } from './calculated-routes-cleanup.scheduler';
import { PricingHttpService } from '../infrastructure/services/pricing.http.service';
import { GoogleProxyService } from './google-proxy.service';
import { ActorKycService } from './actor-kyc.service';
import { KycContractTemplateService } from './kyc-contract-template.service';
import { UserRoleSyncService } from './user-role-sync.service';
import { TransportAssignmentService } from './transport-assignment.service';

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
    ConfigHierarchyService,
    GeocodingService,
    DistanceService,
    DeliveryPricingService,
    PricingHttpService,
    TransporterService,
    AgencyService,
    AddressService,
    GoogleProxyService,
    ActorKycService,
    KycContractTemplateService,
    UserRoleSyncService,
    TransportAssignmentService,
    CalculatedRoutesCleanupScheduler,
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
    ConfigHierarchyService,
    GeocodingService,
    DistanceService,
    DeliveryPricingService,
    PricingHttpService,
    TransporterService,
    AgencyService,
    AddressService,
    GoogleProxyService,
    ActorKycService,
    KycContractTemplateService,
    UserRoleSyncService,
    TransportAssignmentService,
  ],
})
export class ServicesModule {}
