import { DiscoveryService } from './discovery.service';
import { Module } from '@nestjs/common';

@Module({
  providers: [DiscoveryService],
  exports: [DiscoveryService],
})
export class DiscoveryModule {}
