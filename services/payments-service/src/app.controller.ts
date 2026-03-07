import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { Response } from 'express';
import { AppService } from './app.service';

@Controller()
@ApiTags('Health')
export class AppController {
  constructor(private readonly appService: AppService) {}
  private readonly serviceId = 'payments-service';
  private readonly serviceName = 'Payments Service';
  private readonly version = '0.2.1';
  private readonly description =
    'Service de gestion des paiements, requêtes de paiement et webhooks opérateurs.';

  private buildPublicServiceUrl(): string {
    const baseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/payments-service';
    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    return normalizedPrefix
      ? `${normalizedBaseUrl}/${normalizedPrefix}`
      : normalizedBaseUrl;
  }

  private buildRelativePath(path: string): string {
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/payments-service';
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    const normalizedPath = path.replace(/^\/+/, '');
    return normalizedPrefix
      ? `/${normalizedPrefix}/${normalizedPath}`
      : `/${normalizedPath}`;
  }

  @Get()
  @Public()
  @ApiExcludeEndpoint()
  getHome() {
    const now = new Date().toISOString();
    const serviceUrl = this.buildPublicServiceUrl();
    const healthEndpoint = this.buildRelativePath('health');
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

  @Get('health')
  @Public()
  @ApiOperation({ summary: 'Check service health, database connectivity and payment providers status' })
  @ApiResponse({ 
    status: 200, 
    description: 'Service is healthy with at least one provider enabled',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'healthy' },
        service: { type: 'string', example: 'payments-service' },
        uptime: { type: 'number', example: 12345 },
        database: { type: 'string', example: 'connected' },
        providers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', example: 'orange_payment' },
              enabled: { type: 'boolean', example: true },
              lastChecked: { type: 'string', example: '2024-01-01T00:00:00.000Z' }
            }
          }
        },
        providersStatus: { type: 'string', example: 'healthy' },
        providersMessage: { type: 'string', example: 'Service is healthy with 2/4 providers enabled' },
        timestamp: { type: 'string', example: '2024-01-01T00:00:00.000Z' },
        responseTime: { type: 'string', example: '1.23ms' },
        docs: { type: 'string', example: '/docs' }
      }
    }
  })
  @ApiResponse({ status: 503, description: 'Service unavailable (no providers enabled or database error)' })
  async getHealth(@Res() res: Response) {
    const health = await this.appService.getHealth();
    
    const statusCode = health.status === 'healthy' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
    
    return res.status(statusCode).json(health);
  }
}
