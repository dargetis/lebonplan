import { Module } from '@nestjs/common';
import { DrizzleModule } from '../database/drizzle.module';
import { PackageRepositoryService } from './package.repository';
import { DeliveryRepositoryService } from './delivery.repository';
import { RelayPointRepositoryService } from './relay-point.repository';
import { TransporterRepositoryService } from './transporter.repository';

@Module({
  imports: [DrizzleModule],
  providers: [
    PackageRepositoryService,
    DeliveryRepositoryService,
    RelayPointRepositoryService,
    TransporterRepositoryService,
  ],
  exports: [
    PackageRepositoryService,
    DeliveryRepositoryService,
    RelayPointRepositoryService,
    TransporterRepositoryService,
  ],
})
export class RepositoriesModule {}