import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailNotificationService } from '../notifications/email-notification.service';
import { SMSNotificationService } from '../notifications/sms-notification.service';

@Controller()
export class KafkaController {
  constructor(
    private notificationsService: NotificationsService,
    private emailService: EmailNotificationService,
    private smsService: SMSNotificationService,
  ) {}

  @MessagePattern('notifications_topic')
  async handleNotificationEvent(@Payload() message: any) {
    const event = message.value;
    console.log('Received Kafka event:', event);

    if (event.type === 'EMAIL') {
      // event should contain: { userId, templateName, variables }
      const emailNotif = await this.emailService.createEmailNotification(
        event.userId,
        event.templateName,
        event.variables,
      );
      await this.emailService.sendEmail(emailNotif.id);
    } else if (event.type === 'SMS') {
      // event should contain: { userId, phoneNumber, message }
      const smsNotif = await this.smsService.createSMSNotification(
        event.userId,
        event.phoneNumber,
        event.message,
      );
      await this.smsService.sendSMS(smsNotif.id);
    } else if (event.type === 'GENERIC') {
      // event should contain: { userId, message }
      await this.notificationsService.createNotification(event.userId, event.message);
    }
  }
}
