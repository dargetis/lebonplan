import { Module } from '@nestjs/common';
import { PackageController } from './package.controller';
import { RelayPointController } from './relay-point.controller';
import { DeliveryController } from './delivery.controller';
import { SettingsController } from './settings.controller';
import { AddressController } from './address.controller';
import { PricingController } from './pricing.controller';
import { TransporterController } from './transporter.controller';
import { AgencyController } from './agency.controller';
import { AgencyAdminController } from './agency-admin.controller';
import { TransporterAdminController } from './transporter-admin.controller';
import { RelayPointAdminController } from './relay-point-admin.controller';
import { DeliveryAdminController } from './delivery-admin.controller';
import { DashboardController } from './dashboard.controller';
import { GoogleProxyController } from './google-proxy.controller';
import { KycContractTemplateController } from './kyc-contract-template.controller';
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
    AgencyController,
    AgencyAdminController,
    RelayPointAdminController,
    DashboardController,
    GoogleProxyController,
    KycContractTemplateController,
  ],
  exports: []
})
export class ControllersModule { }
