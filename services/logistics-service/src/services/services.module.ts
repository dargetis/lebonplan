import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../repositories/repositories.module';
import { PackageService } from './package.service';
import { DeliveryService } from './delivery.service';

@Module({
  imports: [RepositoriesModule],
  providers: [
    PackageService,
    DeliveryService,
  ],
  exports: [
    PackageService,
    DeliveryService,
  ],
})
export class ServicesModule {}