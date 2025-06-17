import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationStatus } from '@prisma/client';
import { sendEmailWithTemplate } from 'src/utils/email.util';
import { Prisma } from '@prisma/client';

@Injectable()
export class EmailNotificationService {
  constructor(private prisma: PrismaService) { }

  async createEmailNotification(
    userId: number,
    email: string,
    subject: string,
    templateName: string,
    variables: Variables,
  ) {
    return this.prisma.emailNotification.create({
      data: {
        userId,
        email,
        subject,
        templateName,
        variables: variables as Prisma.InputJsonValue,
      },
    });
  }

  async sendEmail(emailNotifId: number): Promise<void> {
    const emailNotif = await this.prisma.emailNotification.findUnique({
      where: { id: emailNotifId },
    });
    if (!emailNotif) {
      throw new Error('EmailNotification not found');
    }

    const variables: Record<string, any> = (emailNotif.variables ??
      {}) as Record<string, any>;

    await sendEmailWithTemplate(
      emailNotif.email,
      emailNotif.subject,
      emailNotif.templateName,
      variables,
    );

    // Mettre à jour le statut
    await this.prisma.emailNotification.update({
      where: { id: emailNotifId },
      data: { status: NotificationStatus.SENT, sentAt: new Date() },
    });
  }

  async retrySendEmail(emailNotifId: number): Promise<void> {
    const emailNotif = await this.prisma.emailNotification.findUnique({
      where: { id: emailNotifId },
    });
    if (!emailNotif || emailNotif.status !== NotificationStatus.FAILED) return;
    await this.sendEmail(emailNotifId);
  }
}
