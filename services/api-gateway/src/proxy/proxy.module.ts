import { Module } from '@nestjs/common';
import { ConsulService } from 'src/consul/consul.service';
import { HttpModule } from '@nestjs/axios';
import { GenericProxyController } from './proxy.controller';
import { DiscoveryModule } from '../discovery/discovery.module';

@Module({
  imports: [HttpModule.register({}), DiscoveryModule],
  controllers: [GenericProxyController],
  providers: [ConsulService],
  exports: [HttpModule],
})
export class ProxyModule {}
