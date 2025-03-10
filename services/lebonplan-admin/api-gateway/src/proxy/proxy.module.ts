import { Module } from '@nestjs/common';
import { ProxyController } from './proxy.controller';
import { ConsulService } from 'src/consul/consul.service';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [HttpModule.register({})],
  controllers: [ProxyController],
  providers: [ConsulService],
  exports: [HttpModule],
})
export class ProxyModule {}
