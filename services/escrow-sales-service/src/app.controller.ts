import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { PrismaClient } from '@generated/prisma';

@ApiTags('System')
@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaClient) {}
  private readonly serviceId = 'escrow-sales-service';
  private readonly serviceName = 'Escrow Sales Service';
  private readonly version = '0.2.0';
  private readonly description =
    "Service de ventes séquestrées: paniers, commandes, négociations et conversations.";

  private buildPublicServiceUrl(): string {
    const baseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/escrow-sales-service';
    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    return normalizedPrefix
      ? `${normalizedBaseUrl}/${normalizedPrefix}`
      : normalizedBaseUrl;
  }

  private buildRelativePath(path: string): string {
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/escrow-sales-service';
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    const normalizedPath = path.replace(/^\/+/, '');
    return normalizedPrefix
      ? `/${normalizedPrefix}/${normalizedPath}`
      : `/${normalizedPath}`;
  }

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
  getServiceInfo() {
    const now = new Date().toISOString();
    const serviceUrl = this.buildPublicServiceUrl();
    const healthEndpoint = this.buildRelativePath('status');
    const docsEndpoint = this.buildRelativePath('docs');

    return {
      id: this.serviceId,
      name: this.serviceName,
      health: healthEndpoint,
      date: now,
      url: serviceUrl,
      service: this.serviceId,
      serviceName: this.serviceName,
      description: this.description,
      serverDate: now,
      version: this.version,
      serviceUrl,
      healthEndpoint,
      docsEndpoint,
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
