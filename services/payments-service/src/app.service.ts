import { Injectable, Inject, HttpStatus } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { DrizzleAsyncProvider } from './database/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ServiceStatusService } from './application/services/service-status.service';

@Injectable()
export class AppService {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
    private readonly serviceStatusService: ServiceStatusService,
    private readonly logger: LoggerService,
  ) { }


  async getHealth() {
    const startTime = process.hrtime.bigint();

    try {
      // Test database connectivity
      const dbResult = await this.db.execute('select 1');
      
      // Get payment providers status
      const providersHealth = await this.serviceStatusService.getHealthStatus();
      
      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;

      const response = {
        status: providersHealth.status === 'healthy' ? 'healthy' : 'unhealthy',
        service: 'payments-service',
        uptime: Math.floor(process.uptime()),
        database: 'connected',
        providers: providersHealth.providers,
        providersStatus: providersHealth.status,
        providersMessage: providersHealth.message,
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`,
        docs: '/docs'
      };

      this.logger.info('Health check completed successfully', {
        status: response.status,
        providersStatus: providersHealth.status,
        enabledProviders: providersHealth.providers.filter(p => p.enabled).length,
        responseTime: response.responseTime
      });

      return response;
    } catch (error) {
      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;

      const response = {
        status: 'unhealthy',
        service: 'payments-service',
        uptime: Math.floor(process.uptime()),
        database: 'disconnected',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`,
        docs: '/docs'
      };

      this.logger.error('Health check failed', 
        error instanceof Error ? error : new Error(String(error)),
        { responseTime: response.responseTime }
      );

      return response;
    }
  }
}
