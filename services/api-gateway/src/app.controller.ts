import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  private readonly serviceId = 'api-gateway';
  private readonly serviceName = 'API Gateway';
  private readonly version = '0.0.1';
  private readonly description =
    'Passerelle HTTP de routage vers les microservices internes.';

  @Get()
  getHome() {
    const baseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1';
    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    const serviceUrl = normalizedPrefix
      ? `${normalizedBaseUrl}/${normalizedPrefix}`
      : normalizedBaseUrl;
    const healthEndpoint = normalizedPrefix
      ? `/${normalizedPrefix}/health`
      : '/health';
    const now = new Date().toISOString();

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
      docsEndpoint: null,
    };
  }

  @Get('/health')
  serviceCheck() {
    return { status: 'ok' };
  }
}
