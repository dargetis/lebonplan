import { Injectable, Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from './database/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

@Injectable()
export class AppService {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase
  ) { }


  async getHealth() {
    const startTime = process.hrtime.bigint();

    try {
      const result = await this.db.execute('select 1');

      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;

      const response = {
        status: 'ok',
        service: 'payments-service',
        uptime: Math.floor(process.uptime()),
        database: 'connected',
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`,
        docs: '/docs'
      };

      console.log('Database connection successful:', result);
      return response;
    } catch (error) {
      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;

      const response = {
        status: 'error',
        service: 'payments-service',
        uptime: Math.floor(process.uptime()),
        database: 'disconnected',
        error: error.message,
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`,
        docs: '/docs'
      };

      console.error('Database connection error:', error);

      return response;
    }
  }
}
