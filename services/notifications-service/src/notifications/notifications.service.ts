import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationStatus } from '@generated/prisma';
import { RealtimeNotificationsService } from './realtime-notifications.service';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private readonly realtimeNotificationsService: RealtimeNotificationsService,
  ) { }

  async createNotification(userId: number, message: string) {
    const notification = await this.prisma.notification.create({
      data: { userId, message },
    });

    this.realtimeNotificationsService.publishToUsers([userId], {
      type: 'notification.created',
      notificationId: notification.id,
      notificationMessage: notification.message,
    });

    return notification;
  }

  async markAsRead(notificationId: number) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });
  }

  async markAsReadForUser(userId: number, notificationId: number) {
    return this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
      },
      data: { read: true },
    });
  }

  async markAllAsReadForUser(userId: number) {
    return this.prisma.notification.updateMany({
      where: {
        userId,
        read: false,
      },
      data: { read: true },
    });
  }

  async getNotificationsForUser(userId: number) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getNotificationsForUserPaginated(
    userId: number,
    limit: number = 10,
    offset: number = 0,
  ) {
    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.notification.count({
        where: { userId },
      }),
    ]);

    return {
      notifications,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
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
