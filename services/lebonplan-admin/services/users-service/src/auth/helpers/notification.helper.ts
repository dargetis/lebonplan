import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Logger } from '@nestjs/common';
import { UserDto } from '../../users/dto/user.dto';

export class NotificationHelper {
  constructor(
    private client: ClientProxy,
    private logger: Logger,
  ) {}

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

    await firstValueFrom(this.client.emit('notifications_topic', event));
    this.logger.log(`Notification (${action}) envoyée à ${user.email}`);
  }
}
