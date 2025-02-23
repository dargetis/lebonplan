import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationStatus } from '@prisma/client';

@Injectable()
export class EmailNotificationService {
  constructor(private prisma: PrismaService) {}

  async createEmailNotification(userId: number, email: string, templateName: string, variables: any) {
    return this.prisma.emailNotification.create({
      data: { userId, email,templateName, variables },
    });
  }

  async sendEmail(emailNotifId: number): Promise<void> {
    const emailNotif = await this.prisma.emailNotification.findUnique({
      where: { id: emailNotifId },
    });
    if (!emailNotif) {
      throw new Error('EmailNotification not found');
    }
    // Appeler ici votre provider email (SendGrid, Mailgun, etc.)
    console.log(`Sending email with template "${emailNotif.templateName}" to user ${emailNotif.userId}`);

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
