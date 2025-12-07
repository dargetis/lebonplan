import { useState, useEffect } from 'react';
import { dataProvider } from '@/providers/data-provider/api';
import Cookies from 'js-cookie';
import { TOKEN_KEY, USERS_SERVICE_URL, ANNOUNCEMENTS_SERVICE_URL, ESCROW_SALES_SERVICE_URL, LOGISTICS_SERVICE_URL, PAYMENTS_SERVICE_URL } from '@/config/services';
import type { DataProvider } from '@refinedev/core';

interface DashboardStats {
  summary: {
    [key: string]: number | string;
  };
  distribution: {
    [key: string]: Record<string, number>;
  };
  evolution: {
    byDay: Array<{ date: string; value?: number;[key: string]: any }>;
    byMonth: Array<{ month: string; value?: number;[key: string]: any }>;
    byYear: Array<{ year: string; value?: number;[key: string]: any }>;
  };
  grouped?: {
    [key: string]: Array<{ label: string; value: number }>;
  };
  comparison: {
    last7Days: number;
    last30Days: number;
    lastMonth: number;
    thisMonth: number;
    growthRate?: number;
  };
}

interface DashboardStatsData {
  users?: DashboardStats;
  announcements?: DashboardStats;
  orders?: DashboardStats;
  deliveries?: DashboardStats;
  payments?: DashboardStats;
}

interface UseDashboardStatsReturn {
  data: DashboardStatsData | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

export const useDashboardStats = (): UseDashboardStatsReturn => {
  const [data, setData] = useState<DashboardStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);

      // Type assertion pour garantir que dataProvider est défini
      const provider: DataProvider = dataProvider as DataProvider;

      if (!provider || !provider.custom) {
        throw new Error('Data provider is not available');
      }

      const token = Cookies.get(TOKEN_KEY);
      const headers = {
        Authorization: token ? `Bearer ${token}` : '',
      };

      // Fetch all stats in parallel
      const [usersStats, announcementsStats, ordersStats, deliveriesStats, paymentsStats] = await Promise.allSettled([
        provider.custom<DashboardStats>({
          url: `${USERS_SERVICE_URL}/admin/dashboard/stats`,
          method: 'get',
          headers,
        }),
        provider.custom<DashboardStats>({
          url: `${ANNOUNCEMENTS_SERVICE_URL}/admin/dashboard/stats`,
          method: 'get',
          headers,
        }),
        provider.custom<DashboardStats>({
          url: `${ESCROW_SALES_SERVICE_URL}/admin/dashboard/stats`,
          method: 'get',
          headers,
        }),
        provider.custom<DashboardStats>({
          url: `${LOGISTICS_SERVICE_URL}/admin/dashboard/stats`,
          method: 'get',
          headers,
        }),
        provider.custom<DashboardStats>({
          url: `${PAYMENTS_SERVICE_URL}/admin/dashboard/stats`,
          method: 'get',
          headers,
        }),
      ]);

      const statsData: DashboardStatsData = {};

      // Helper function to safely extract and type data
      const extractStats = (result: PromiseSettledResult<{ data: DashboardStats }>, serviceName: string): DashboardStats | undefined => {
        if (result.status === 'fulfilled' && result.value?.data) {
          const stats = result.value.data;
          // Validate that it has the required structure
          if (stats && stats.summary && stats.distribution && stats.evolution && stats.comparison) {
            console.log(`✅ Stats loaded for ${serviceName}:`, stats.summary);
            return stats;
          } else {
            console.warn(`⚠️ Invalid stats structure for ${serviceName}:`, stats);
          }
        } else if (result.status === 'rejected') {
          console.error(`❌ Failed to load stats for ${serviceName}:`, result.reason);
        }
        return undefined;
      };

      const usersData = extractStats(usersStats, 'users');
      if (usersData) statsData.users = usersData;

      const announcementsData = extractStats(announcementsStats, 'announcements');
      if (announcementsData) statsData.announcements = announcementsData;

      const ordersData = extractStats(ordersStats, 'orders');
      if (ordersData) statsData.orders = ordersData;

      const deliveriesData = extractStats(deliveriesStats, 'deliveries');
      if (deliveriesData) statsData.deliveries = deliveriesData;

      const paymentsData = extractStats(paymentsStats, 'payments');
      if (paymentsData) statsData.payments = paymentsData;

      console.log('📊 Dashboard stats loaded:', {
        users: !!statsData.users,
        announcements: !!statsData.announcements,
        orders: !!statsData.orders,
        deliveries: !!statsData.deliveries,
        payments: !!statsData.payments,
      });

      setData(statsData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch dashboard stats'));
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    data,
    loading,
    error,
    refetch: fetchStats,
  };
};
