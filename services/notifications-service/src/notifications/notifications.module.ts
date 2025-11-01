import { Module } from '@nestjs/common';
import { EmailNotificationService } from './email-notification.service';
import { SMSNotificationService } from './sms-notification.service';
import { PrismaService } from '../prisma.service';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationEventHandler } from './events/notification.event-handler';

@Module({
  providers: [
    NotificationsService,
    EmailNotificationService,
    SMSNotificationService,
    PrismaService,
  ],
  controllers: [NotificationsController, NotificationEventHandler],
  exports: [
    NotificationsService,
    EmailNotificationService,
    SMSNotificationService,
  ],
})
export class NotificationsModule { }
