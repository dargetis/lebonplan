import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { PrismaService } from './prisma.service';
import { NotificationsModule } from './notifications/notifications.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    KafkaModule.forProducer({
      clientId: 'notifications-service',
      brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
      groupId: process.env.KAFKA_GROUP || 'notifications-consumer'
    }),
    NotificationsModule
  ],
  controllers: [AppController],
  providers: [PrismaService, AppService],
})
export class AppModule { }
