import {
  Controller,
  Get,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DverifyAuthGuard } from '../common/guards/dverify-auth.guard';
import { PrismaClient, PromotionStatus, PromotionType } from '@generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthPayload } from '../common/interfaces/auth-payload.interface';

@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@Controller('admin/dashboard')
@UseGuards(DverifyAuthGuard)
export class DashboardController {
  constructor(private readonly prisma: PrismaClient) { }

  @Get('stats')
  @ApiOperation({ summary: 'Get dashboard statistics for announcements' })
  @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'month', 'year'], description: 'Period for evolution data' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of data points' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
  async getStats(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'day',
    @Query('limit') limit?: string,
  ) {
    // Check if user is admin
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin');
    if (!isAdmin) {
      throw new Error('Admin access required');
    }

    const limitNum = limit ? parseInt(limit, 10) : (period === 'day' ? 30 : period === 'month' ? 12 : 5);

    // Summary stats
    const totalAnnouncements = await this.prisma.announcement.count();

    const activePromotions = await this.prisma.promotion.count({
      where: { status: PromotionStatus.ACTIVE },
    });

    // Revenue from promotions
    const paidPromotions = await this.prisma.promotion.findMany({
      where: { status: { in: [PromotionStatus.PAID, PromotionStatus.ACTIVE] } },
    });
    // Note: Le revenu réel devrait venir du payments-service, ici on compte juste les promotions payées
    const totalRevenue = paidPromotions.length * 1000; // Estimation - à remplacer par vraie logique

    // Distribution by category
    const announcementsByCategory = await this.prisma.announcement.groupBy({
      by: ['categoryId'],
      _count: { id: true },
    });

    const categories = await this.prisma.category.findMany({
      where: { id: { in: announcementsByCategory.map(a => a.categoryId) } },
    });

    const byCategory: Record<string, number> = {};
    announcementsByCategory.forEach(item => {
      const category = categories.find(c => c.id === item.categoryId);
      byCategory[category?.name || 'Unknown'] = item._count.id;
    });

    // Distribution by promotion type
    const promotionsByType = await this.prisma.promotion.groupBy({
      by: ['type'],
      _count: { id: true },
    });

    const byPromotionType: Record<string, number> = {
      BOOST: 0,
      SPONSOR: 0,
      none: totalAnnouncements - activePromotions,
    };

    promotionsByType.forEach(item => {
      byPromotionType[item.type] = item._count.id;
    });

    // Evolution data
    const now = new Date();
    const evolutionByDay: Array<{ date: string; value: number; revenue: number }> = [];
    const evolutionByMonth: Array<{ month: string; value: number; revenue: number }> = [];
    const evolutionByYear: Array<{ year: string; value: number; revenue: number }> = [];

    // Last 30 days
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const count = await this.prisma.announcement.count({
        where: {
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      });

      const dayPromotions = await this.prisma.promotion.count({
        where: {
          status: { in: [PromotionStatus.PAID, PromotionStatus.ACTIVE] },
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      });

      evolutionByDay.push({
        date: startOfDay.toISOString().split('T')[0],
        value: count,
        revenue: dayPromotions * 1000, // Estimation
      });
    }

    // Last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now);
      date.setMonth(date.getMonth() - i);
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);

      const count = await this.prisma.announcement.count({
        where: {
          createdAt: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      const monthPromotions = await this.prisma.promotion.count({
        where: {
          status: { in: [PromotionStatus.PAID, PromotionStatus.ACTIVE] },
          createdAt: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      evolutionByMonth.push({
        month: `${startOfMonth.getFullYear()}-${String(startOfMonth.getMonth() + 1).padStart(2, '0')}`,
        value: count,
        revenue: monthPromotions * 1000, // Estimation
      });
    }

    // Last 5 years
    for (let i = 4; i >= 0; i--) {
      const year = now.getFullYear() - i;
      const startOfYear = new Date(year, 0, 1);
      const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

      const count = await this.prisma.announcement.count({
        where: {
          createdAt: {
            gte: startOfYear,
            lte: endOfYear,
          },
        },
      });

      const yearPromotions = await this.prisma.promotion.count({
        where: {
          status: { in: [PromotionStatus.PAID, PromotionStatus.ACTIVE] },
          createdAt: {
            gte: startOfYear,
            lte: endOfYear,
          },
        },
      });

      evolutionByYear.push({
        year: String(year),
        value: count,
        revenue: yearPromotions * 1000, // Estimation
      });
    }

    // Total views and interactions
    const totalViews = await this.prisma.announcement.aggregate({
      _sum: { viewCount: true },
    });

    const totalInteractions = await this.prisma.announcement.aggregate({
      _sum: { interactionCount: true },
    });

    const totalFavorites = await this.prisma.favorite.count();

    // Comparison periods
    const last7Days = new Date(now);
    last7Days.setDate(last7Days.getDate() - 7);
    const last30Days = new Date(now);
    last30Days.setDate(last30Days.getDate() - 30);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const newAnnouncementsLast7Days = await this.prisma.announcement.count({
      where: { createdAt: { gte: last7Days } },
    });

    const newAnnouncementsLast30Days = await this.prisma.announcement.count({
      where: { createdAt: { gte: last30Days } },
    });

    const newAnnouncementsLastMonth = await this.prisma.announcement.count({
      where: {
        createdAt: {
          gte: lastMonth,
          lt: thisMonth,
        },
      },
    });

    const newAnnouncementsThisMonth = await this.prisma.announcement.count({
      where: { createdAt: { gte: thisMonth } },
    });

    const growthRate = newAnnouncementsLastMonth > 0
      ? ((newAnnouncementsThisMonth - newAnnouncementsLastMonth) / newAnnouncementsLastMonth) * 100
      : 0;

    // Revenue by category (estimation)
    const revenueByCategory = Object.entries(byCategory).map(([label, count]) => ({
      label,
      value: Math.round((count / totalAnnouncements) * totalRevenue),
    }));

    return {
      summary: {
        totalAnnouncements,
        activePromotions,
        totalRevenue,
        totalViews: totalViews._sum.viewCount || 0,
        totalInteractions: totalInteractions._sum.interactionCount || 0,
        totalFavorites,
        newAnnouncementsToday: evolutionByDay[evolutionByDay.length - 1]?.value || 0,
      },
      distribution: {
        byCategory,
        byPromotionType,
      },
      evolution: {
        byDay: evolutionByDay,
        byMonth: evolutionByMonth,
        byYear: evolutionByYear,
      },
      grouped: {
        revenueByCategory,
      },
      comparison: {
        last7Days: newAnnouncementsLast7Days,
        last30Days: newAnnouncementsLast30Days,
        lastMonth: newAnnouncementsLastMonth,
        thisMonth: newAnnouncementsThisMonth,
        growthRate: Math.round(growthRate * 100) / 100,
      },
    };
  }
}
