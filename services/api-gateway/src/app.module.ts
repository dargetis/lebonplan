// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConsulModule } from './consul/consul.module';
import { ProxyModule } from './proxy/proxy.module';
import { DiscoveryService } from './discovery/discovery.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ConsulModule,
    ProxyModule,
  ],
  providers: [DiscoveryService],
})
export class AppModule {}
