import { Module } from '@nestjs/common';
import { PackageController } from './package.controller';
import { ServicesModule } from '../services/services.module';
import { SharedModule } from '../modules/shared.module';

@Module({
  imports: [ServicesModule, SharedModule],
  controllers: [PackageController],
  exports: []
})
export class ControllersModule {}