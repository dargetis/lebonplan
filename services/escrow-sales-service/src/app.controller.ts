import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { PrismaClient } from '@generated/prisma';

@ApiTags('System')
@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaClient) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Service info',
    description: 'Get basic information about the escrow sales service (public endpoint)'
  })
  @ApiResponse({
    status: 200,
    description: 'Service information',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        service: { type: 'string', example: 'escrow-sales-service' },
        timestamp: { type: 'string', example: '2025-07-28T10:00:00.000Z' }
      }
    }
  })
  getServiceInfo(): { status: string; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: 'escrow-sales-service',
      timestamp: new Date().toISOString()
    };
  }

  @Get('status')
  @Public()
  @ApiOperation({
    summary: 'Check service health and database connectivity',
    description: 'Check if the escrow sales service is running and database is accessible (public endpoint for monitoring)'
  })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        service: { type: 'string', example: 'escrow-sales-service' },
        uptime: { type: 'number', example: 12345 },
        database: { type: 'string', example: 'connected' },
        timestamp: { type: 'string', example: '2025-07-28T10:00:00.000Z' }
      }
    }
  })
  @ApiResponse({ status: 503, description: 'Service unavailable' })
  async getStatus() {
    const startTime = process.hrtime.bigint();
    
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      
      const endTime = process.hrtime.bigint();
      const responseTime = Number(endTime - startTime) / 1000000;
      
      return {
        status: 'ok',
        service: 'escrow-sales-service',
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
        service: 'escrow-sales-service',
        uptime: Math.floor(process.uptime()),
        database: 'disconnected',
        error: error.message,
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime.toFixed(2)}ms`
      };
    }
  }
}
