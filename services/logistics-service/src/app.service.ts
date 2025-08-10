import { Injectable } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  async getStatus() {
    const startTime = process.hrtime.bigint();
    
    try {
      const sql = postgres(process.env.POSTGRES_DATABASE_URL!);
      const db = drizzle(sql);
      
      await sql`SELECT 1`;
      await sql.end();
      
      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;
      
      return {
        status: 'ok',
        service: 'logistics-service',
        uptime: Math.floor(process.uptime()),
        database: 'connected',
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`
      };
    } catch (error) {
      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;
      
      return {
        status: 'error',
        service: 'logistics-service',
        uptime: Math.floor(process.uptime()),
        database: 'disconnected',
        error: error.message,
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`
      };
    }
  }
}
