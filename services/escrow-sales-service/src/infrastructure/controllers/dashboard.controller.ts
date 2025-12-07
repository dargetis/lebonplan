import {
    Controller,
    Get,
    Query,
    HttpStatus,
    HttpException,
    Req,
    Inject
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiQuery,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { PrismaClient, OrderStatus, EscrowStatus } from '@generated/prisma';

import {
    ApiStandardErrors,
    ApiError
} from '../dto/responses/common.response';

@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@Controller('admin/dashboard')
export class DashboardController {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    @Get('stats')
    @ApiOperation({
        summary: 'Get dashboard statistics for orders and sales',
        description: 'Retrieve comprehensive statistics for the escrow sales service. Admin access only.'
    })
    @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'month', 'year'], description: 'Period for evolution data' })
    @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of data points' })
    @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
    @ApiStandardErrors()
    @ApiError(403, 'Forbidden - Admin access required')
    async getStats(
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'day',
        @Query('limit') limit?: string,
    ) {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            // Check if user is admin
            const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin');
            if (!isAdmin) {
                throw new HttpException('Admin access required', HttpStatus.FORBIDDEN);
            }

            const limitNum = limit ? parseInt(limit, 10) : (period === 'day' ? 30 : period === 'month' ? 12 : 5);

            logger.info('Get dashboard stats request received (admin)', {
                userId,
                period,
                limit: limitNum
            });

            // Summary stats
            const totalOrders = await this.prisma.order.count();
            const activeCarts = await this.prisma.cart.count();
            const totalConversations = await this.prisma.conversation.count();
            const activeNegotiations = await this.prisma.negotiation.count({
                where: { status: { in: ['PENDING', 'ONGOING'] } },
            });

            // Revenue stats
            const revenueStats = await this.prisma.order.aggregate({
                where: { status: { in: ['COMPLETED', 'FULLY_DELIVERED'] } },
                _sum: { totalAmount: true },
            });

            const totalRevenue = revenueStats._sum.totalAmount || 0;

            // Distribution by status
            const ordersByStatus = await this.prisma.order.groupBy({
                by: ['status'],
                _count: { id: true },
            });

            const byStatus: Record<string, number> = {};
            ordersByStatus.forEach(item => {
                byStatus[item.status] = item._count.id;
            });

            // Escrows by status
            const escrowsByStatus = await this.prisma.escrow.groupBy({
                by: ['status'],
                _count: { id: true },
            });

            const escrowsByStatusMap: Record<string, number> = {};
            escrowsByStatus.forEach(item => {
                escrowsByStatusMap[item.status] = item._count.id;
            });

            // Evolution data
            const now = new Date();
            const evolutionByDay: Array<{ date: string; orders: number; revenue: number }> = [];
            const evolutionByMonth: Array<{ month: string; orders: number; revenue: number }> = [];
            const evolutionByYear: Array<{ year: string; orders: number; revenue: number }> = [];

            // Last 30 days
            for (let i = 29; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);
                const startOfDay = new Date(date.setHours(0, 0, 0, 0));
                const endOfDay = new Date(date.setHours(23, 59, 59, 999));

                const dayOrders = await this.prisma.order.count({
                    where: {
                        createdAt: {
                            gte: startOfDay,
                            lte: endOfDay,
                        },
                    },
                });

                const dayRevenue = await this.prisma.order.aggregate({
                    where: {
                        createdAt: {
                            gte: startOfDay,
                            lte: endOfDay,
                        },
                        status: { in: ['COMPLETED', 'FULLY_DELIVERED'] },
                    },
                    _sum: { totalAmount: true },
                });

                evolutionByDay.push({
                    date: startOfDay.toISOString().split('T')[0],
                    orders: dayOrders,
                    revenue: dayRevenue._sum.totalAmount || 0,
                });
            }

            // Last 12 months
            for (let i = 11; i >= 0; i--) {
                const date = new Date(now);
                date.setMonth(date.getMonth() - i);
                const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
                const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);

                const monthOrders = await this.prisma.order.count({
                    where: {
                        createdAt: {
                            gte: startOfMonth,
                            lte: endOfMonth,
                        },
                    },
                });

                const monthRevenue = await this.prisma.order.aggregate({
                    where: {
                        createdAt: {
                            gte: startOfMonth,
                            lte: endOfMonth,
                        },
                        status: { in: ['COMPLETED', 'FULLY_DELIVERED'] },
                    },
                    _sum: { totalAmount: true },
                });

                evolutionByMonth.push({
                    month: `${startOfMonth.getFullYear()}-${String(startOfMonth.getMonth() + 1).padStart(2, '0')}`,
                    orders: monthOrders,
                    revenue: monthRevenue._sum.totalAmount || 0,
                });
            }

            // Last 5 years
            for (let i = 4; i >= 0; i--) {
                const year = now.getFullYear() - i;
                const startOfYear = new Date(year, 0, 1);
                const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

                const yearOrders = await this.prisma.order.count({
                    where: {
                        createdAt: {
                            gte: startOfYear,
                            lte: endOfYear,
                        },
                    },
                });

                const yearRevenue = await this.prisma.order.aggregate({
                    where: {
                        createdAt: {
                            gte: startOfYear,
                            lte: endOfYear,
                        },
                        status: { in: ['COMPLETED', 'FULLY_DELIVERED'] },
                    },
                    _sum: { totalAmount: true },
                });

                evolutionByYear.push({
                    year: String(year),
                    orders: yearOrders,
                    revenue: yearRevenue._sum.totalAmount || 0,
                });
            }

            // Comparison periods
            const last7Days = new Date(now);
            last7Days.setDate(last7Days.getDate() - 7);
            const last30Days = new Date(now);
            last30Days.setDate(last30Days.getDate() - 30);
            const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

            const ordersLast7Days = await this.prisma.order.count({
                where: { createdAt: { gte: last7Days } },
            });

            const ordersLast30Days = await this.prisma.order.count({
                where: { createdAt: { gte: last30Days } },
            });

            const ordersLastMonth = await this.prisma.order.count({
                where: {
                    createdAt: {
                        gte: lastMonth,
                        lt: thisMonth,
                    },
                },
            });

            const ordersThisMonth = await this.prisma.order.count({
                where: { createdAt: { gte: thisMonth } },
            });

            const growthRate = ordersLastMonth > 0
                ? ((ordersThisMonth - ordersLastMonth) / ordersLastMonth) * 100
                : 0;

            // Revenue by status
            const revenueByStatus = await Promise.all(
                Object.keys(byStatus).map(async (status) => {
                    const revenue = await this.prisma.order.aggregate({
                        where: { status: status as OrderStatus },
                        _sum: { totalAmount: true },
                    });
                    return {
                        label: status,
                        value: revenue._sum.totalAmount || 0,
                    };
                })
            );

            // Average order value
            const avgOrderValue = totalOrders > 0
                ? Math.round(totalRevenue / totalOrders)
                : 0;

            return {
                summary: {
                    totalOrders,
                    totalRevenue,
                    activeCarts,
                    totalConversations,
                    activeNegotiations,
                    averageOrderValue: avgOrderValue,
                    newOrdersToday: evolutionByDay[evolutionByDay.length - 1]?.orders || 0,
                },
                distribution: {
                    byStatus,
                    escrowsByStatus: escrowsByStatusMap,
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
                    last7Days: ordersLast7Days,
                    last30Days: ordersLast30Days,
                    lastMonth: ordersLastMonth,
                    thisMonth: ordersThisMonth,
                    growthRate: Math.round(growthRate * 100) / 100,
                },
            };

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in dashboard stats endpoint', error as Error, {
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving dashboard statistics',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}
