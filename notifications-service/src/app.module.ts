import { Module } from '@nestjs/common';
import { KafkaModule } from './kafka/kafka.module';
import { PrismaService } from './prisma.service';
import { NotificationsModule } from './notifications/notifications.module';
import { ConsulModule } from './consul/consul.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [NotificationsModule, KafkaModule, ConsulModule],
  controllers: [AppController],
  providers: [PrismaService, AppService],
})
export class AppModule {}

