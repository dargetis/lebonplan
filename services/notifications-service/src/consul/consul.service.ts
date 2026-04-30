import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Consul from 'consul';
import { networkInterfaces } from 'os';

@Injectable()
export class ConsulService implements OnModuleDestroy {
  private readonly logger = new Logger(ConsulService.name);

  private readonly consul: Consul;
  private readonly port = +(process.env.PORT ?? 3000);
  private readonly consulHost = process.env.CONSUL_SERVICE_HOST ?? 'consul'; // ← nom du service docker‑compose
  private readonly consulPort = +(process.env.CONSUL_SERVICE_PORT ?? 8500);

  private readonly containerIp = this.getContainerIp();
  private readonly serviceId = `notifications-service-${this.containerIp}-${this.port}`;

  constructor() {
    /* --- INITIALISATION CORRECTE DU CLIENT -------------------------- */
    this.consul = new Consul({
      host: this.consulHost,
      port: this.consulPort,
    });
  }

  /* ------------------------------------------------------------------ */
  async registerService(): Promise<void> {
    const healthUrl = `http://${this.containerIp}:${this.port}/health`;
    const retries = 10;
    const delay = 3_000;

    for (let i = 1; i <= retries; i++) {
      try {
        const res = await fetch(healthUrl);
        if (res.ok) {
          this.logger.log('✅ Service accessible, enregistrement dans Consul…');

          await this.consul.agent.service.register({
            name: 'notifications-service',
            id: this.serviceId,
            address: this.containerIp,
            port: this.port,
            check: {
              name: `notifications-service-health-${this.serviceId}`,
              http: healthUrl,
              interval: '10s',
              timeout: '5s',
              deregistercriticalserviceafter: '60s',
            },
          });

          this.logger.log(`✅ Service enregistré (ID : ${this.serviceId})`);
          this.logger.log(`🌍 Health‑check : ${healthUrl}`);
          return;
        }
      } catch (e) {
        this.logger.warn(
          `Tentative ${i}/${retries}: Consul indisponible (${(e as Error).message})`,
        );
      }
      await new Promise((r) => setTimeout(r, delay));
    }

    this.logger.error(
      `❌ Impossible d'enregistrer le service après ${retries} tentatives.`,
    );
  }

  /* ------------------------------------------------------------------ */
  async onModuleDestroy() {
    try {
      await this.consul.agent.service.deregister(this.serviceId);
      this.logger.warn(`🗑️ Service supprimé de Consul : ${this.serviceId}`);
    } catch (err) {
      this.logger.error(
        `⚠️ Erreur de suppression Consul : ${(err as Error).message}`,
      );
    }
  }

  /* ------------------------------------------------------------------ */
  private getContainerIp(): string {
    try {
      const nets = networkInterfaces();
      for (const name of Object.keys(nets)) {
        const iface = nets[name];
        if (!iface) continue;
        for (const config of iface) {
          if (config.family === 'IPv4' && !config.internal) {
            return config.address;
          }
        }
      }
    } catch {
      this.logger.warn('Fallback: networkInterfaces indisponible');
    }
    return 'localhost';
  }
}
