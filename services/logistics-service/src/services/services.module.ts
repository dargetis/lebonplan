import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../repositories/repositories.module';
import { SharedModule } from '../modules/shared.module';
import { PackageService } from './package.service';
import { DeliveryService } from './delivery.service';
import { QRCodeService } from './qrcode.service';
import { TrackingService } from './tracking.service';
import { RelayPointService } from './relay-point.service';

@Module({
  imports: [RepositoriesModule, SharedModule],
  providers: [
    PackageService,
    DeliveryService,
    QRCodeService,
    TrackingService,
    RelayPointService,
  ],
  exports: [
    PackageService,
    DeliveryService,
    QRCodeService,
    TrackingService,
    RelayPointService,
  ],
})
export class ServicesModule {}