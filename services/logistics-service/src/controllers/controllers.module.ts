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
import { AgencyAdminController } from './agency-admin.controller';
import { TransporterAdminController } from './transporter-admin.controller';
import { RelayPointAdminController } from './relay-point-admin.controller';
import { AgencyPricingAdminController } from './agency-pricing-admin.controller';
import { DeliveryAdminController } from './delivery-admin.controller';
import { DashboardController } from './dashboard.controller';
import { ServicesModule } from '../services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { SharedModule } from '../modules/shared.module';

@Module({
  imports: [ServicesModule, RepositoriesModule, SharedModule],
  controllers: [
    PackageController,
    RelayPointController,
    DeliveryController,
    DeliveryAdminController,
    SettingsController,
    AddressController,
    PricingController,
    TransporterController,
    TransporterAdminController,
    AgencyPricingController,
    AgencyPricingAdminController,
    AgencyController,
    AgencyAdminController,
    RelayPointAdminController,
    DashboardController,
  ],
  exports: []
})
export class ControllersModule { }