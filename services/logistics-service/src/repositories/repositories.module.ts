import { Module } from '@nestjs/common';
import { DrizzleModule } from '../database/drizzle.module';
import { PackageRepositoryService } from './package.repository';
import { DeliveryRepositoryService } from './delivery.repository';
import { RelayPointRepositoryService } from './relay-point.repository';
import { TransporterRepositoryService } from './transporter.repository';
import { DeliveryStepRepositoryService } from './delivery-step.repository';
import { SettingsRepositoryService } from './settings.repository';
import { AgencyPricingRepositoryService } from './agency-pricing.repository';
import { AgencyRepositoryService } from './agency.repository';

@Module({
  imports: [DrizzleModule],
  providers: [
    PackageRepositoryService,
    DeliveryRepositoryService,
    RelayPointRepositoryService,
    TransporterRepositoryService,
    DeliveryStepRepositoryService,
    SettingsRepositoryService,
    AgencyPricingRepositoryService,
    AgencyRepositoryService,
  ],
  exports: [
    PackageRepositoryService,
    DeliveryRepositoryService,
    RelayPointRepositoryService,
    TransporterRepositoryService,
    DeliveryStepRepositoryService,
    SettingsRepositoryService,
    AgencyPricingRepositoryService,
    AgencyRepositoryService,
  ],
})
export class RepositoriesModule {}