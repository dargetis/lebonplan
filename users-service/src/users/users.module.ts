import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { PrismaService } from 'src/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { KafkaClientModule } from '../common/kafka-client.module';
import { OutboxProcessor } from './outbox.processor';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    KafkaClientModule.register('NOTIFICATION_SERVICE', 'notifications-group'),
    KafkaClientModule.register('USER_EVENTS_PRODUCER', 'user-service-group'),
    ScheduleModule.forRoot(),
  ],
  providers: [UsersService, PrismaService, JwtService, OutboxProcessor],
  controllers: [UsersController],
})
export class UsersModule {}
