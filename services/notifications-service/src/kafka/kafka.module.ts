import { Module } from '@nestjs/common';
import { KafkaController } from './kafka.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [KafkaController],
})
export class KafkaModule {}
