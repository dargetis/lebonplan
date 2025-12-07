import {
  Controller,
  Get,
  UseGuards,
  Req,
  Query,
  Logger,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags, ApiQuery } from '@nestjs/swagger';
import { DverifyAuthGuard } from '../auth/guards/dverify-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma.service';
import { RequestWithUser } from '../auth/interfaces/request-with-user.interface';

@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@Controller('admin/dashboard')
@UseGuards(DverifyAuthGuard, RolesGuard)
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(private readonly prisma: PrismaService) { }

  @Get('stats')
  @Roles('admin')
  @ApiOperation({ summary: 'Get dashboard statistics for users' })
  @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'month', 'year'], description: 'Period for evolution data' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of data points (default: 30 for days, 12 for months)' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
  async getStats(
    @Req() req: RequestWithUser,
    @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'day',
    @Query('limit') limit?: string,
  ) {
    this.logger.log('Getting dashboard statistics', { userId: req.user?.id });

    const limitNum = limit ? parseInt(limit, 10) : (period === 'day' ? 30 : period === 'month' ? 12 : 5);

    // Summary stats
    const totalUsers = await this.prisma.user.count();
    const verifiedUsers = await this.prisma.user.count({ where: { emailVerified: true } });
    const unverifiedUsers = totalUsers - verifiedUsers;

    // Users by role
    const usersWithRoles = await this.prisma.user.findMany({
      include: { roles: true },
    });

    const byRole: Record<string, number> = {};
    usersWithRoles.forEach(user => {
      user.roles.forEach(role => {
        byRole[role.roleName] = (byRole[role.roleName] || 0) + 1;
      });
    });

    // Evolution data
    const now = new Date();
    const evolutionByDay: Array<{ date: string; value: number }> = [];
    const evolutionByMonth: Array<{ month: string; value: number }> = [];
    const evolutionByYear: Array<{ year: string; value: number }> = [];

    // Last 30 days
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const count = await this.prisma.user.count({
        where: {
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      });

      evolutionByDay.push({
        date: startOfDay.toISOString().split('T')[0],
        value: count,
      });
    }

    // Last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now);
      date.setMonth(date.getMonth() - i);
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);

      const count = await this.prisma.user.count({
        where: {
          createdAt: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      evolutionByMonth.push({
        month: `${startOfMonth.getFullYear()}-${String(startOfMonth.getMonth() + 1).padStart(2, '0')}`,
        value: count,
      });
    }

    // Last 5 years
    for (let i = 4; i >= 0; i--) {
      const year = now.getFullYear() - i;
      const startOfYear = new Date(year, 0, 1);
      const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

      const count = await this.prisma.user.count({
        where: {
          createdAt: {
            gte: startOfYear,
            lte: endOfYear,
          },
        },
      });

      evolutionByYear.push({
        year: String(year),
        value: count,
      });
    }

    // Reviews stats
    const totalReviews = await this.prisma.review.count();
    const avgRating = await this.prisma.review.aggregate({
      _avg: { score: true },
    });

    // Comparison periods
    const last7Days = new Date(now);
    last7Days.setDate(last7Days.getDate() - 7);
    const last30Days = new Date(now);
    last30Days.setDate(last30Days.getDate() - 30);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const newUsersLast7Days = await this.prisma.user.count({
      where: { createdAt: { gte: last7Days } },
    });

    const newUsersLast30Days = await this.prisma.user.count({
      where: { createdAt: { gte: last30Days } },
    });

    const newUsersLastMonth = await this.prisma.user.count({
      where: {
        createdAt: {
          gte: lastMonth,
          lt: thisMonth,
        },
      },
    });

    const newUsersThisMonth = await this.prisma.user.count({
      where: { createdAt: { gte: thisMonth } },
    });

    const growthRate = newUsersLastMonth > 0
      ? ((newUsersThisMonth - newUsersLastMonth) / newUsersLastMonth) * 100
      : 0;

    return {
      summary: {
        totalUsers,
        verifiedUsers,
        unverifiedUsers,
        totalReviews,
        averageRating: avgRating._avg.score || 0,
        newUsersToday: evolutionByDay[evolutionByDay.length - 1]?.value || 0,
      },
      distribution: {
        byRole,
        byVerificationStatus: {
          verified: verifiedUsers,
          unverified: unverifiedUsers,
        },
      },
      evolution: {
        byDay: evolutionByDay,
        byMonth: evolutionByMonth,
        byYear: evolutionByYear,
      },
      comparison: {
        last7Days: newUsersLast7Days,
        last30Days: newUsersLast30Days,
        lastMonth: newUsersLastMonth,
        thisMonth: newUsersThisMonth,
        growthRate: Math.round(growthRate * 100) / 100,
      },
    };
  }
}
