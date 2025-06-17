import { Module } from '@nestjs/common';
import { EmailNotificationService } from './email-notification.service';
import { SMSNotificationService } from './sms-notification.service';
import { PrismaService } from '../prisma.service';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';

@Module({
  providers: [
    NotificationsService,
    EmailNotificationService,
    SMSNotificationService,
    PrismaService,
  ],
  controllers: [NotificationsController],
  exports: [
    NotificationsService,
    EmailNotificationService,
    SMSNotificationService,
  ],
})
export class NotificationsModule {}
