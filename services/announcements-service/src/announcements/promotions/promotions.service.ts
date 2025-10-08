import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaClient, PromotionStatus, PromotionType } from '@generated/prisma';
import { CreatePromotionDto } from './dtos/create-promotion.dto';

@Injectable()
export class PromotionsService {
  constructor(private prisma: PrismaClient) { }

  create(announcementId: string, dto: CreatePromotionDto) {
    const now = new Date();
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    let status: PromotionStatus = PromotionStatus.PENDING;
    if (dto.paymentId) {
      status = start <= now ? PromotionStatus.ACTIVE : PromotionStatus.PAID;
    }
    return this.prisma.promotion.create({
      data: {
        announcementId,
        type: dto.type,
        startDate: start,
        endDate: end,
        paymentId: dto.paymentId,
        status,
      },
    });
  }

  async activate(promotionId: string) {
    const promo = await this.prisma.promotion.findUnique({
      where: { id: promotionId },
    });
    if (!promo)
      throw new NotFoundException(`Promotion ${promotionId} not found`);
    if (!promo.paymentId) {
      throw new BadRequestException('Promotion has not been paid');
    }
    if (promo.startDate > new Date()) {
      throw new BadRequestException(
        'Promotion start date has not been reached',
      );
    }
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

  activateDuePromotions() {
    return this.prisma.promotion.updateMany({
      where: {
        status: PromotionStatus.PAID,
        startDate: { lte: new Date() },
      },
      data: { status: PromotionStatus.ACTIVE },
    });
  }

  private async ensureExists(id: string) {
    const p = await this.prisma.promotion.findUnique({ where: { id } });
    if (!p) throw new NotFoundException(`Promotion ${id} not found`);
  }
}
