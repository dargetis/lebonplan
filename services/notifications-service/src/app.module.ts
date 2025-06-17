import { Module } from '@nestjs/common';
import { KafkaModule } from './kafka/kafka.module';
import { PrismaService } from './prisma.service';
import { NotificationsModule } from './notifications/notifications.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [NotificationsModule, KafkaModule],
  controllers: [AppController],
  providers: [PrismaService, AppService],
})
export class AppModule {}
