import { Injectable, Logger } from '@nestjs/common';
import Consul from 'consul';

@Injectable()
export class ConsulService {
  private readonly consul: Consul;
  private readonly logger = new Logger(ConsulService.name);

  constructor() {
    this.consul = new Consul({
      host: process.env.CONSUL_SERVICE_HOST ?? 'consul',
      port: +(process.env.CONSUL_SERVICE_PORT ?? 8500),
    });
  }

  /**
   * 🔍 Récupère dynamiquement l'URL d'un microservice depuis Consul
   */
  async getServiceUrl(serviceName: string): Promise<string | null> {
    try {
      const services = await this.consul.agent.service.list();
      const service = Object.values(services).find(
        (s: any) => s.Service === serviceName,
      );

      if (!service) {
        this.logger.warn(`⚠️ Service ${serviceName} non trouvé dans Consul.`);
        return null;
      }

      return `http://${service.Address}:${service.Port}`;
    } catch (error) {
      this.logger.error(`❌ Erreur Consul: ${error.message}`);
      return null;
    }
  }
}
