import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProxyModule } from './proxy/proxy.module';
import { ConsulModule } from './consul/consul.module';

@Module({
  imports: [ProxyModule, ConsulModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
