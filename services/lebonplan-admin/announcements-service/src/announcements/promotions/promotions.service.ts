import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient, PromotionStatus, PromotionType } from '@prisma/client';
import { CreatePromotionDto } from './dtos/create-promotion.dto';

@Injectable()
export class PromotionsService {
  constructor(private prisma: PrismaClient) {}

  create(announcementId: string, dto: CreatePromotionDto) {
    return this.prisma.promotion.create({
      data: {
        announcementId,
        type: dto.type,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        paymentId: dto.paymentId,
      },
    });
  }

  async activate(promotionId: string) {
    await this.ensureExists(promotionId);
    return this.prisma.promotion.update({
      where: { id: promotionId },
      data: { status: PromotionStatus.ACTIVE },
    });
  }

  async cancel(promotionId: string) {
    await this.ensureExists(promotionId);
    return this.prisma.promotion.update({
      where: { id: promotionId },
      data: { status: PromotionStatus.CANCELED },
    });
  }

  findByAnnouncement(announcementId: string) {
    return this.prisma.promotion.findMany({
      where: { announcementId },
      orderBy: { startDate: 'desc' },
    });
  }

  findActiveAnnouncements(type: PromotionType) {
    const now = new Date();
    return this.prisma.announcement.findMany({
      where: {
        promotions: {
          some: {
            type,
            status: PromotionStatus.ACTIVE,
            startDate: { lte: now },
            endDate: { gte: now },
          },
        },
      },
      include: { category: true },
    });
  }

  expirePastPromotions() {
    return this.prisma.promotion.updateMany({
      where: {
        status: PromotionStatus.ACTIVE,
        endDate: { lt: new Date() },
      },
      data: { status: PromotionStatus.EXPIRED },
    });
  }

  private async ensureExists(id: string) {
    const p = await this.prisma.promotion.findUnique({ where: { id } });
    if (!p) throw new NotFoundException(`Promotion ${id} not found`);
  }
}
