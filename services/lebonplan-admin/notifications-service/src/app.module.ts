import { Module } from '@nestjs/common';
import { KafkaModule } from './kafka/kafka.module';
import { PrismaService } from './prisma.service';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [NotificationsModule, KafkaModule],
  providers: [PrismaService],
})
export class AppModule {}

