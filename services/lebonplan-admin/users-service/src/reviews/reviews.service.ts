import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { RateSellerDto } from './dto/rate-seller.dto';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async rateSeller(sellerId: number, reviewerId: number, dto: RateSellerDto) {
    if (sellerId === reviewerId) {
      throw new ForbiddenException('Vous ne pouvez pas vous noter vous-même');
    }

    const seller = await this.prisma.user.findUnique({
      where: { id: sellerId },
    });
    if (!seller) throw new NotFoundException('Vendeur introuvable');

    const review = await this.prisma.review.upsert({
      where: {
        reviewerId_sellerId: {
          reviewerId,
          sellerId,
        },
      },
      update: {
        score: dto.score,
        comment: dto.comment,
        updatedAt: new Date(),
      },
      create: {
        reviewerId,
        sellerId,
        score: dto.score,
        comment: dto.comment,
      },
    });

    const [total, count] = await this.prisma.$transaction([
      this.prisma.review.aggregate({
        where: { sellerId },
        _sum: { score: true },
      }),
      this.prisma.review.count({ where: { sellerId } }),
    ]);

    const rate = total._sum.score! / count;

    await this.prisma.user.update({
      where: { id: sellerId },
      data: {
        rate,
        rateCount: count,
      },
    });

    return {
      message: 'Évaluation enregistrée avec succès',
      rate,
      rateCount: count,
    };
  }

  async getReviewsForSeller(sellerId: number) {
    const reviews = await this.prisma.review.findMany({
      where: { sellerId },
      include: {
        reviewer: {
          select: {
            id: true,
            username: true,
            profilePicture: true,
          },
        },
      },
    });
    return reviews;
  }

  async getReviewsByUser(userId: number) {
    return this.prisma.review.findMany({
      where: { reviewerId: userId },
      include: {
        seller: {
          select: {
            id: true,
            username: true,
            profilePicture: true,
          },
        },
      },
    });
  }
}


