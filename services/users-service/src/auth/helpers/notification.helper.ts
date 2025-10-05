import { Logger } from '@nestjs/common';
import { UserDto } from '../../users/dto/user.dto';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

export class NotificationHelper {
  constructor(
    private kafkaProducer: KafkaProducerService,
    private logger: Logger,
  ) { }

  async sendNotification(
    action: string,
    user: UserDto,
    code: string,
    templateName: string,
    subject: string,
  ) {
    const event = {
      type: 'EMAIL',
      action,
      data: {
        userId: user.id,
        email: user.email,
        subject,
        templateName,
        variables: { code, username: user.username, userEmail: user.email },
      },
    };

    await this.kafkaProducer.emit(KAFKA_EVENTS['notifications-service'].NOTIFICATION_SEND, {
      notificationType: event.type,
      action: event.action,
      userId: event.data.userId,
      email: event.data.email,
      subject: event.data.subject,
      templateName: event.data.templateName,
      variables: event.data.variables
    });
    this.logger.log(`Notification (${action}) envoyée à ${user.email}`);
  }
}
