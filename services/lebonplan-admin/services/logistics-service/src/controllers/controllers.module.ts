import { Module } from '@nestjs/common';
import { PackageController } from './package.controller';
import { RelayPointController } from './relay-point.controller';
import { ServicesModule } from '../services/services.module';
import { SharedModule } from '../modules/shared.module';

@Module({
  imports: [ServicesModule, SharedModule],
  controllers: [PackageController, RelayPointController],
  exports: []
})
export class ControllersModule {}