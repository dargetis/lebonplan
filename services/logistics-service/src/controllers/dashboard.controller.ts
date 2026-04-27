import {
  Controller,
  Get,
  Query,
  Req,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, count, sql, and, gte, lte, or, inArray } from 'drizzle-orm';
import { deliveries, agencies, relayPoints, transporters, packages, agencyRelayPoint } from '../database/schema';

@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@Controller('admin/dashboard')
export class DashboardController {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly logger: LoggerService
  ) { }

  @Get('stats')
  @ApiOperation({
    summary: 'Get dashboard statistics for logistics',
    description: 'Retrieve comprehensive statistics for the logistics service. Admin access only.'
  })
  @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'month', 'year'], description: 'Period for evolution data' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of data points' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
  async getStats(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'day',
    @Query('limit') limit?: string,
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    // Check if user is admin
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin');
    if (!isAdmin) {
      throw new ForbiddenException('Admin access required');
    }

    const limitNum = limit ? parseInt(limit, 10) : (period === 'day' ? 30 : period === 'month' ? 12 : 5);

    logger.info('Get dashboard stats request received (admin)', {
      userId,
      period,
      limit: limitNum
    });

    // Summary stats
    const [totalDeliveriesResult] = await this.db
      .select({ count: count() })
      .from(deliveries);

    const [activeAgenciesResult] = await this.db
      .select({ count: count() })
      .from(agencies)
      .where(
        and(
          eq(agencies.isActive, true),
          or(eq(agencies.kycStatus, 'approved'), eq(agencies.kycStatus, 'exempt')),
        ),
      );

    const [activeRelayPointsResult] = await this.db
      .select({ count: count() })
      .from(relayPoints)
      .where(
        and(
          eq(relayPoints.status, 'active'),
          or(eq(relayPoints.kycStatus, 'approved'), eq(relayPoints.kycStatus, 'exempt')),
        ),
      );

    const [totalPackagesResult] = await this.db
      .select({ count: count() })
      .from(packages);

    const totalDeliveries = totalDeliveriesResult?.count || 0;
    const activeAgencies = activeAgenciesResult?.count || 0;
    const activeRelayPoints = activeRelayPointsResult?.count || 0;
    const totalPackages = totalPackagesResult?.count || 0;

    // Distribution by status
    const deliveriesByStatus = await this.db
      .select({
        status: deliveries.status,
        count: count(),
      })
      .from(deliveries)
      .groupBy(deliveries.status);

    const byStatus: Record<string, number> = {};
    deliveriesByStatus.forEach(item => {
      byStatus[item.status] = Number(item.count);
    });

    // Distribution by agency
    // Les packages sont liés aux relay points, qui sont liés aux agencies via agency_relay_point
    // On utilise initialRelayPointId ou finalRelayPointId pour trouver l'agence
    // Note: Un package peut avoir deux relay points (initial et final), donc on peut avoir des doublons
    // On va compter distinctement par delivery pour éviter les doublons
    const deliveriesByAgencyQueryInitial = await this.db
      .select({
        agencyId: agencyRelayPoint.agencyId,
        deliveryId: deliveries.id,
      })
      .from(deliveries)
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .leftJoin(relayPoints, eq(packages.initialRelayPointId, relayPoints.id))
      .leftJoin(agencyRelayPoint, eq(relayPoints.id, agencyRelayPoint.relayPointId))
      .where(sql`${agencyRelayPoint.agencyId} IS NOT NULL`);

    const deliveriesByAgencyQueryFinal = await this.db
      .select({
        agencyId: agencyRelayPoint.agencyId,
        deliveryId: deliveries.id,
      })
      .from(deliveries)
      .innerJoin(packages, eq(deliveries.packageId, packages.id))
      .leftJoin(relayPoints, eq(packages.finalRelayPointId, relayPoints.id))
      .leftJoin(agencyRelayPoint, eq(relayPoints.id, agencyRelayPoint.relayPointId))
      .where(sql`${agencyRelayPoint.agencyId} IS NOT NULL`);

    // Combiner les résultats et compter les deliveries uniques par agence
    const allDeliveriesByAgency = [...deliveriesByAgencyQueryInitial, ...deliveriesByAgencyQueryFinal];
    const uniqueDeliveriesByAgency = new Map<string, Set<string>>(); // agencyId -> Set<deliveryId>

    allDeliveriesByAgency.forEach(item => {
      if (item.agencyId) {
        if (!uniqueDeliveriesByAgency.has(item.agencyId)) {
          uniqueDeliveriesByAgency.set(item.agencyId, new Set());
        }
        uniqueDeliveriesByAgency.get(item.agencyId)!.add(item.deliveryId);
      }
    });

    const agencyIds = Array.from(uniqueDeliveriesByAgency.keys());
    const agencyMap: Record<string, string> = {};

    if (agencyIds.length > 0) {
      const agencyList = await this.db
        .select({ id: agencies.id, name: agencies.name })
        .from(agencies)
        .where(inArray(agencies.id, agencyIds));

      agencyList.forEach(agency => {
        agencyMap[agency.id] = agency.name;
      });
    }

    const byAgency: Record<string, number> = {};
    uniqueDeliveriesByAgency.forEach((deliveryIds, agencyId) => {
      const agencyName = agencyMap[agencyId] || 'Unknown';
      byAgency[agencyName] = deliveryIds.size;
    });

    // Evolution data
    const now = new Date();
    const evolutionByDay: Array<{ date: string; deliveries: number; completed: number }> = [];
    const evolutionByMonth: Array<{ month: string; deliveries: number; completed: number }> = [];
    const evolutionByYear: Array<{ year: string; deliveries: number; completed: number }> = [];

    // Last 30 days
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const [dayDeliveriesResult] = await this.db
        .select({ count: count() })
        .from(deliveries)
        .where(
          and(
            gte(deliveries.createdAt, startOfDay),
            lte(deliveries.createdAt, endOfDay)
          )
        );

      const [dayCompletedResult] = await this.db
        .select({ count: count() })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.status, 'completed'),
            gte(deliveries.completedAt, startOfDay),
            lte(deliveries.completedAt, endOfDay)
          )
        );

      evolutionByDay.push({
        date: startOfDay.toISOString().split('T')[0],
        deliveries: Number(dayDeliveriesResult?.count || 0),
        completed: Number(dayCompletedResult?.count || 0),
      });
    }

    // Last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now);
      date.setMonth(date.getMonth() - i);
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);

      const [monthDeliveriesResult] = await this.db
        .select({ count: count() })
        .from(deliveries)
        .where(
          and(
            gte(deliveries.createdAt, startOfMonth),
            lte(deliveries.createdAt, endOfMonth)
          )
        );

      const [monthCompletedResult] = await this.db
        .select({ count: count() })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.status, 'completed'),
            gte(deliveries.completedAt, startOfMonth),
            lte(deliveries.completedAt, endOfMonth)
          )
        );

      evolutionByMonth.push({
        month: `${startOfMonth.getFullYear()}-${String(startOfMonth.getMonth() + 1).padStart(2, '0')}`,
        deliveries: Number(monthDeliveriesResult?.count || 0),
        completed: Number(monthCompletedResult?.count || 0),
      });
    }

    // Last 5 years
    for (let i = 4; i >= 0; i--) {
      const year = now.getFullYear() - i;
      const startOfYear = new Date(year, 0, 1);
      const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

      const [yearDeliveriesResult] = await this.db
        .select({ count: count() })
        .from(deliveries)
        .where(
          and(
            gte(deliveries.createdAt, startOfYear),
            lte(deliveries.createdAt, endOfYear)
          )
        );

      const [yearCompletedResult] = await this.db
        .select({ count: count() })
        .from(deliveries)
        .where(
          and(
            eq(deliveries.status, 'completed'),
            gte(deliveries.completedAt, startOfYear),
            lte(deliveries.completedAt, endOfYear)
          )
        );

      evolutionByYear.push({
        year: String(year),
        deliveries: Number(yearDeliveriesResult?.count || 0),
        completed: Number(yearCompletedResult?.count || 0),
      });
    }

    // Comparison periods
    const last7Days = new Date(now);
    last7Days.setDate(last7Days.getDate() - 7);
    const last30Days = new Date(now);
    last30Days.setDate(last30Days.getDate() - 30);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [deliveriesLast7DaysResult] = await this.db
      .select({ count: count() })
      .from(deliveries)
      .where(gte(deliveries.createdAt, last7Days));

    const [deliveriesLast30DaysResult] = await this.db
      .select({ count: count() })
      .from(deliveries)
      .where(gte(deliveries.createdAt, last30Days));

    const [deliveriesLastMonthResult] = await this.db
      .select({ count: count() })
      .from(deliveries)
      .where(
        and(
          gte(deliveries.createdAt, lastMonth),
          lte(deliveries.createdAt, thisMonth)
        )
      );

    const [deliveriesThisMonthResult] = await this.db
      .select({ count: count() })
      .from(deliveries)
      .where(gte(deliveries.createdAt, thisMonth));

    const deliveriesLast7Days = Number(deliveriesLast7DaysResult?.count || 0);
    const deliveriesLast30Days = Number(deliveriesLast30DaysResult?.count || 0);
    const deliveriesLastMonth = Number(deliveriesLastMonthResult?.count || 0);
    const deliveriesThisMonth = Number(deliveriesThisMonthResult?.count || 0);

    const growthRate = deliveriesLastMonth > 0
      ? ((deliveriesThisMonth - deliveriesLastMonth) / deliveriesLastMonth) * 100
      : 0;

    // Performance by agency (success rate)
    const performanceByAgency = await Promise.all(
      Object.entries(byAgency).map(async ([agencyName, total]) => {
        const agency = await this.db
          .select({ id: agencies.id })
          .from(agencies)
          .where(eq(agencies.name, agencyName))
          .limit(1);

        if (agency.length === 0) {
          return { label: agencyName, value: 0 };
        }

        // Obtenir les relay points de cette agence
        const agencyRelayPoints = await this.db
          .select({ relayPointId: agencyRelayPoint.relayPointId })
          .from(agencyRelayPoint)
          .where(eq(agencyRelayPoint.agencyId, agency[0].id));

        const relayPointIds = agencyRelayPoints.map(arp => arp.relayPointId);

        if (relayPointIds.length === 0) {
          return { label: agencyName, value: 0 };
        }

        // Compter les deliveries complétées pour les packages liés à ces relay points
        const [completedResult] = await this.db
          .select({ count: count() })
          .from(deliveries)
          .innerJoin(packages, eq(deliveries.packageId, packages.id))
          .where(
            and(
              or(
                inArray(packages.initialRelayPointId, relayPointIds),
                inArray(packages.finalRelayPointId, relayPointIds)
              ),
              eq(deliveries.status, 'completed')
            )
          );

        const completed = Number(completedResult?.count || 0);
        const successRate = total > 0 ? (completed / total) * 100 : 0;

        return {
          label: agencyName,
          value: Math.round(successRate * 100) / 100,
        };
      })
    );

    return {
      summary: {
        totalDeliveries,
        activeAgencies,
        activeRelayPoints,
        totalPackages,
        newDeliveriesToday: evolutionByDay[evolutionByDay.length - 1]?.deliveries || 0,
      },
      distribution: {
        byStatus,
        byAgency,
      },
      evolution: {
        byDay: evolutionByDay,
        byMonth: evolutionByMonth,
        byYear: evolutionByYear,
      },
      grouped: {
        performanceByAgency,
      },
      comparison: {
        last7Days: deliveriesLast7Days,
        last30Days: deliveriesLast30Days,
        lastMonth: deliveriesLastMonth,
        thisMonth: deliveriesThisMonth,
        growthRate: Math.round(growthRate * 100) / 100,
      },
    };
  }
}
