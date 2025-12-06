import { Module } from '@nestjs/common';
import { DrizzleModule } from '../database/drizzle.module';
import { PackageRepository } from './package.repository';
import { DeliveryRepository } from './delivery.repository';
import { RelayPointRepository } from './relay-point.repository';
import { TransporterRepository } from './transporter.repository';
import { DeliveryStepRepository } from './delivery-step.repository';
import { SettingsRepository } from './settings.repository';
import { AgencyPricingRepository } from './agency-pricing.repository';
import { AgencyRepository } from './agency.repository';
import { AddressRepository } from './address.repository';
import { CalculatedRoutesRepository } from './calculated-routes.repository';

@Module({
  imports: [DrizzleModule],
  providers: [
    PackageRepository,
    DeliveryRepository,
    RelayPointRepository,
    TransporterRepository,
    DeliveryStepRepository,
    SettingsRepository,
    AgencyPricingRepository,
    AgencyRepository,
    AddressRepository,
    CalculatedRoutesRepository,
  ],
  exports: [
    PackageRepository,
    DeliveryRepository,
    RelayPointRepository,
    TransporterRepository,
    DeliveryStepRepository,
    SettingsRepository,
    AgencyPricingRepository,
    AgencyRepository,
    AddressRepository,
    CalculatedRoutesRepository,
  ],
})
export class RepositoriesModule { }