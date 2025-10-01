import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaMessage } from '@lebonplan/shared-kafka';
import { NotificationsService } from '../notifications.service';
import { EmailNotificationService } from '../email-notification.service';
import { SMSNotificationService } from '../sms-notification.service';

@Controller()
export class NotificationEventHandler {
  private loger = new Logger(NotificationEventHandler.name);
  constructor(
    private notificationsService: NotificationsService,
    private emailService: EmailNotificationService,
    private smsService: SMSNotificationService,
  ) { }

  @MessagePattern(KAFKA_EVENTS['notifications-service'].NOTIFICATION_SEND)
  async handleNotificationSend(@Payload() message: KafkaMessage) {
    const event = {
      type: message.payload.notificationType,
      action: message.payload.action, // ✅ AJOUTÉ : action pour identifier le type d'email
      data: {
        userId: message.payload.userId,
        email: message.payload.email,
        subject: message.payload.subject,
        templateName: message.payload.templateName,
        variables: message.payload.variables,
        phoneNumber: message.payload.phoneNumber,
        message: message.payload.message
      }
    };

    this.loger.log('Received Kafka event:', event.type, event.action ? `(${event.action})` : '');

    if (event.type === 'EMAIL') {
      // event should contain: { userId, templateName, variables }
      const emailNotif = await this.emailService.createEmailNotification(
        event.data.userId,
        event.data.email,
        event.data.subject,
        event.data.templateName,
        event.data.variables,
      );
      await this.emailService.sendEmail(emailNotif.id);
    } else if (event.type === 'SMS') {
      // event should contain: { userId, phoneNumber, message }
      const smsNotif = await this.smsService.createSMSNotification(
        event.data.userId,
        event.data.phoneNumber,
        event.data.message,
      );
      await this.smsService.sendSMS(smsNotif.id);
    } else if (event.type === 'GENERIC') {
      // event should contain: { userId, message }
      await this.notificationsService.createNotification(
        event.data.userId,
        event.data.message,
      );
    }
  }
}
