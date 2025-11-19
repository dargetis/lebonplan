import { Module } from '@nestjs/common';
import { PackageController } from './package.controller';
import { RelayPointController } from './relay-point.controller';
import { DeliveryController } from './delivery.controller';
import { SettingsController } from './settings.controller';
import { AddressController } from './address.controller';
import { PricingController } from './pricing.controller';
import { TransporterController } from './transporter.controller';
import { AgencyPricingController } from './agency-pricing.controller';
import { AgencyController } from './agency.controller';
import { ServicesModule } from '../services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { SharedModule } from '../modules/shared.module';

@Module({
  imports: [ServicesModule, RepositoriesModule, SharedModule],
  controllers: [
    PackageController,
    RelayPointController,
    DeliveryController,
    SettingsController,
    AddressController,
    PricingController,
    TransporterController,
    AgencyPricingController,
    AgencyController,
  ],
  exports: []
})
export class ControllersModule {}