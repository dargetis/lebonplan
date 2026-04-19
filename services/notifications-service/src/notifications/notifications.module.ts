import { Module } from '@nestjs/common';
import { EmailNotificationService } from './email-notification.service';
import { SMSNotificationService } from './sms-notification.service';
import { PrismaService } from '../prisma.service';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationEventHandler } from './events/notification.event-handler';
import { LogisticsNotificationEventHandler } from './events/logistics-notification.event-handler';
import { RealtimeNotificationsService } from './realtime-notifications.service';
import { UsersKafkaService } from './services/users.kafka.service';

@Module({
  providers: [
    NotificationsService,
    RealtimeNotificationsService,
    EmailNotificationService,
    SMSNotificationService,
    PrismaService,
    UsersKafkaService,
  ],
  controllers: [NotificationsController, NotificationEventHandler, LogisticsNotificationEventHandler],
  exports: [
    NotificationsService,
    RealtimeNotificationsService,
    EmailNotificationService,
    SMSNotificationService,
  ],
})
export class NotificationsModule { }
