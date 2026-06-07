import { Controller, Get, Query, HttpCode, HttpStatus, Req, ForbiddenException, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CurrentUser, AuthPayload, AuthGuard } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { PaymentRepository } from '../repositories/payment.repository';

@Controller('admin/dashboard')
@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly logger: LoggerService
  ) { }

  @Get('stats')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get dashboard statistics for payments',
    description: 'Retrieves comprehensive statistics for the payments service. Admin access only.'
  })
  @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'month', 'year'], description: 'Period for evolution data' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of data points' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getStats(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'day',
    @Query('limit') limit?: string,
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    // roles sont des strings minuscules issus du JWT Veridot (ex: 'admin', 'user')
    const isAdmin = Array.isArray(user.roles) && user.roles.includes('admin');
    if (!isAdmin) {
      throw new ForbiddenException('Admin access required');
    }

    const limitNum = limit ? parseInt(limit, 10) : (period === 'day' ? 30 : period === 'month' ? 12 : 5);

    logger.info('Getting dashboard statistics (admin)', { userId, period, limit: limitNum });

    // Summary stats - Note: PaymentRepository methods need to be extended for these queries
    // For now, we'll use the existing methods and calculate what we can
    const totalPayments = await this.paymentRepository.count();
    const completedPayments = await this.paymentRepository.count('completed');
    const failedPayments = await this.paymentRepository.count('failed');
    const pendingPayments = await this.paymentRepository.count('pending');
    const processingPayments = await this.paymentRepository.count('processing');

    // Get all payments to calculate revenue (this might be slow for large datasets)
    // In production, you'd want to add aggregate methods to the repository
    const allPayments = await this.paymentRepository.findAll(10000, 0); // Get a large batch

    // Revenus encaissés et confirmés (status = completed)
    const totalRevenueEncaisse = allPayments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    // Revenus en attente de confirmation (status = processing)
    const totalRevenueEnAttente = allPayments
      .filter(p => p.status === 'processing')
      .reduce((sum, p) => sum + p.amount, 0);

    // Revenus = uniquement les paiements réellement encaissés et confirmés.
    // Les paiements `processing` (ex : Orange Money non encore accepté par
    // l'utilisateur) ne doivent PAS être comptés comme des ventes, sinon le
    // dashboard diverge de l'état réel des commandes côté acheteur.
    const totalRevenue = totalRevenueEncaisse;

    // Distribution by status
    const byStatus: Record<string, number> = {
      pending: pendingPayments,
      processing: await this.paymentRepository.count('processing'),
      completed: completedPayments,
      failed: failedPayments,
      cancelled: await this.paymentRepository.count('cancelled'),
    };

    // Evolution data - Note: This requires date-based queries which might need repository extensions
    // For now, we'll create a simplified version
    const now = new Date();
    const evolutionByDay: Array<{ date: string; payments: number; revenue: number }> = [];
    const evolutionByMonth: Array<{ month: string; payments: number; revenue: number }> = [];
    const evolutionByYear: Array<{ year: string; payments: number; revenue: number }> = [];

    // Last 30 days - Simplified: we'll use the payments we already fetched
    // In production, add date-based filtering to repository
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const dayPayments = allPayments.filter(p => {
        const paymentDate = new Date(p.createdAt).toISOString().split('T')[0];
        return paymentDate === dateStr;
      });

      const dayRevenue = dayPayments
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + p.amount, 0);

      evolutionByDay.push({
        date: dateStr,
        payments: dayPayments.length,
        revenue: dayRevenue,
      });
    }

    // Last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now);
      date.setMonth(date.getMonth() - i);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const monthPayments = allPayments.filter(p => {
        const paymentDate = new Date(p.createdAt);
        return paymentDate.getFullYear() === date.getFullYear() &&
          paymentDate.getMonth() === date.getMonth();
      });

      const monthRevenue = monthPayments
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + p.amount, 0);

      evolutionByMonth.push({
        month: monthStr,
        payments: monthPayments.length,
        revenue: monthRevenue,
      });
    }

    // Last 5 years
    for (let i = 4; i >= 0; i--) {
      const year = now.getFullYear() - i;
      const yearStr = String(year);

      const yearPayments = allPayments.filter(p => {
        const paymentDate = new Date(p.createdAt);
        return paymentDate.getFullYear() === year;
      });

      const yearRevenue = yearPayments
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + p.amount, 0);

      evolutionByYear.push({
        year: yearStr,
        payments: yearPayments.length,
        revenue: yearRevenue,
      });
    }

    // Comparison periods
    const last7Days = new Date(now);
    last7Days.setDate(last7Days.getDate() - 7);
    const last30Days = new Date(now);
    last30Days.setDate(last30Days.getDate() - 30);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const paymentsLast7Days = allPayments.filter(p =>
      new Date(p.createdAt) >= last7Days
    ).length;

    const paymentsLast30Days = allPayments.filter(p =>
      new Date(p.createdAt) >= last30Days
    ).length;

    const paymentsLastMonth = allPayments.filter(p => {
      const paymentDate = new Date(p.createdAt);
      return paymentDate >= lastMonth && paymentDate < thisMonth;
    }).length;

    const paymentsThisMonth = allPayments.filter(p =>
      new Date(p.createdAt) >= thisMonth
    ).length;

    const growthRate = paymentsLastMonth > 0
      ? ((paymentsThisMonth - paymentsLastMonth) / paymentsLastMonth) * 100
      : 0;

    // Success rate
    const successRate = totalPayments > 0
      ? (completedPayments / totalPayments) * 100
      : 0;

    // Revenue by status
    const revenueByStatus = Object.entries(byStatus).map(([status, count]) => {
      const statusPayments = allPayments.filter(p => p.status === status);
      const revenue = statusPayments.reduce((sum, p) => sum + p.amount, 0);
      return {
        label: status,
        value: revenue,
      };
    });

    return {
      summary: {
        totalPayments,
        completedPayments,
        failedPayments,
        pendingPayments,
        processingPayments,
        totalRevenue,
        totalRevenueEncaisse, // Revenus encaissés et confirmés (completed)
        totalRevenueEnAttente, // Revenus en attente (processing)
        successRate: Math.round(successRate * 100) / 100,
        newPaymentsToday: evolutionByDay[evolutionByDay.length - 1]?.payments || 0,
      },
      distribution: {
        byStatus,
      },
      evolution: {
        byDay: evolutionByDay,
        byMonth: evolutionByMonth,
        byYear: evolutionByYear,
      },
      grouped: {
        revenueByStatus,
      },
      comparison: {
        last7Days: paymentsLast7Days,
        last30Days: paymentsLast30Days,
        lastMonth: paymentsLastMonth,
        thisMonth: paymentsThisMonth,
        growthRate: Math.round(growthRate * 100) / 100,
      },
    };
  }
}
