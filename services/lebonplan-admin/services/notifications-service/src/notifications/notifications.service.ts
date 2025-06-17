import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationStatus } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async createNotification(userId: number, message: string) {
    return this.prisma.notification.create({
      data: { userId, message },
    });
  }

  async markAsRead(notificationId: number) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });
  }

  async getNotificationsForUser(userId: number) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateNotificationStatus(
    notificationId: number,
    status: NotificationStatus,
  ) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { status },
    });
  }
}
