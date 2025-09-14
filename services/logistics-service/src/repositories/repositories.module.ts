import { Module } from '@nestjs/common';
import { DrizzleModule } from '../database/drizzle.module';
import { PackageRepositoryService } from './package.repository';
import { DeliveryRepositoryService } from './delivery.repository';
import { RelayPointRepositoryService } from './relay-point.repository';
import { TransporterRepositoryService } from './transporter.repository';
import { DeliveryStepRepositoryService } from './delivery-step.repository';

@Module({
  imports: [DrizzleModule],
  providers: [
    PackageRepositoryService,
    DeliveryRepositoryService,
    RelayPointRepositoryService,
    TransporterRepositoryService,
    DeliveryStepRepositoryService,
  ],
  exports: [
    PackageRepositoryService,
    DeliveryRepositoryService,
    RelayPointRepositoryService,
    TransporterRepositoryService,
    DeliveryStepRepositoryService,
  ],
})
export class RepositoriesModule {}