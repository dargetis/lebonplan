// src/discovery/discovery.service.ts
import { Inject, Injectable, Logger } from '@nestjs/common';
import Consul from 'consul';

@Injectable()
export class DiscoveryService {
  private readonly logger = new Logger(DiscoveryService.name);

  constructor(@Inject('CONSUL') private readonly consul: Consul) {}

  /** Renvoie l’URL (http://addr:port) d’une instance saine */
  async resolve(service: string): Promise<string> {
    const list = await this.consul.health.service({
      service,
      passing: true,
    });

    if (!list.length) {
      throw new Error(`No healthy instance for ${service}`);
    }

    // LB aléatoire (changez pour round‑robin si besoin)
    const picked = list[Math.floor(Math.random() * list.length)];
    const { Address, Port } = picked.Service;

    const url = `http://${Address}:${Port}`;
    this.logger.verbose(`→ ${service} → ${url}`);
    return url;
  }
}
