import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { AppService } from './app.service';

@Controller()
@ApiTags('System')
export class AppController {
  constructor(private readonly appService: AppService) { }
  private readonly serviceId = 'logistics-service';
  private readonly serviceName = 'Logistics Service';
  private readonly version = '0.2.1';
  private readonly description =
    'Service de logistique pour colis, livraisons, transporteurs et points relais.';

  private buildPublicServiceUrl(): string {
    const baseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/logistics-service';
    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    return normalizedPrefix
      ? `${normalizedBaseUrl}/${normalizedPrefix}`
      : normalizedBaseUrl;
  }

  private buildRelativePath(path: string): string {
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/logistics-service';
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    const normalizedPath = path.replace(/^\/+/, '');
    return normalizedPrefix
      ? `/${normalizedPrefix}/${normalizedPath}`
      : `/${normalizedPath}`;
  }

  @Get()
  @Public()
  getHome() {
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
  @ApiOperation({ summary: 'Check service health and database connectivity' })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        service: { type: 'string', example: 'logistics-service' },
        uptime: { type: 'number', example: 12345 },
        database: { type: 'string', example: 'connected' },
        timestamp: { type: 'string', example: '2024-01-01T00:00:00.000Z' }
      }
    }
  })
  @ApiResponse({ status: 503, description: 'Service unavailable' })
  async getStatus() {
    return this.appService.getStatus();
  }
}
