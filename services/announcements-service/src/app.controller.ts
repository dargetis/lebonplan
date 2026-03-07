import { Controller, Get } from '@nestjs/common';
import { Public } from '@lebonplan/shared-auth';

@Controller()
export class AppController {
  private readonly serviceId = 'announcements-service';
  private readonly serviceName = 'Announcements Service';
  private readonly version = '0.2.1';
  private readonly description =
    "Service de gestion des annonces, catégories et attributs d'annonces.";

  private buildPublicServiceUrl(): string {
    const baseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/announcements-service';
    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
    return normalizedPrefix
      ? `${normalizedBaseUrl}/${normalizedPrefix}`
      : normalizedBaseUrl;
  }

  private buildRelativePath(path: string): string {
    const urlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/announcements-service';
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

  @Get('/health')
  @Public()
  serviceCheck() {
    return { status: 'ok' };
  }
}
