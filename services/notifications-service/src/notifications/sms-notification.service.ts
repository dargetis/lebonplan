import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationStatus } from '@prisma/client';

@Injectable()
export class SMSNotificationService {
  constructor(private prisma: PrismaService) {}

  async createSMSNotification(
    userId: number,
    phoneNumber: string,
    message: string,
  ) {
    return this.prisma.sMSNotification.create({
      data: { userId, phoneNumber, message },
    });
  }

  async sendSMS(smsNotifId: number): Promise<void> {
    const smsNotif = await this.prisma.sMSNotification.findUnique({
      where: { id: smsNotifId },
    });
    if (!smsNotif) {
      throw new Error('SMSNotification not found');
    }
    // Appeler ici votre provider SMS (Twilio, etc.)
    console.log(`Sending SMS to ${smsNotif.phoneNumber}: ${smsNotif.message}`);

    await this.prisma.sMSNotification.update({
      where: { id: smsNotifId },
      data: { status: NotificationStatus.SENT, sentAt: new Date() },
    });
  }

  async retrySendSMS(smsNotifId: number): Promise<void> {
    const smsNotif = await this.prisma.sMSNotification.findUnique({
      where: { id: smsNotifId },
    });
    if (!smsNotif || smsNotif.status !== NotificationStatus.FAILED) return;
    await this.sendSMS(smsNotifId);
  }
}
