// src/consul/consul.module.ts
import { Global, Module } from '@nestjs/common';
import Consul from 'consul';

@Global()
@Module({
  providers: [
    {
      provide: 'CONSUL',
      useFactory: () =>
        new Consul({
          host: process.env.CONSUL_HOST ?? 'consul',
          port: +(process.env.CONSUL_PORT ?? 8500),
        }),
    },
  ],
  exports: ['CONSUL'],
})
export class ConsulModule {}
