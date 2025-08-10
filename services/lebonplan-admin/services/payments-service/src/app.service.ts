import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaClient) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getStatus() {
    const startTime = process.hrtime.bigint();
    
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      
      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;
      
      return {
        status: 'ok',
        service: 'payments-service',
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
        service: 'payments-service',
        uptime: Math.floor(process.uptime()),
        database: 'disconnected',
        error: error.message,
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`
      };
    }
  }
}
