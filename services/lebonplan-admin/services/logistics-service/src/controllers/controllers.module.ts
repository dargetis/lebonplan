import { Module } from '@nestjs/common';
import { PackageController } from './package.controller';
import { RelayPointController } from './relay-point.controller';
import { DeliveryController } from './delivery.controller';
import { ServicesModule } from '../services/services.module';
import { RepositoriesModule } from '../repositories/repositories.module';
import { SharedModule } from '../modules/shared.module';

@Module({
  imports: [ServicesModule, RepositoriesModule, SharedModule],
  controllers: [PackageController, RelayPointController, DeliveryController],
  exports: []
})
export class ControllersModule {}