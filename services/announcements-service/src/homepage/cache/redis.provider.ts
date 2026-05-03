import { Logger, Provider } from '@nestjs/common';
import Redis from 'ioredis';

export const REDIS_CLIENT = Symbol('HOMEPAGE_REDIS_CLIENT');
export type RedisClient = Redis | null;

/**
 * Provider Redis dédié au module homepage.
 *
 * Choix:
 * - Connexion lazy (ne bloque pas le démarrage du service si Redis est down).
 * - lazyConnect: true + maxRetriesPerRequest: 1 pour qu'une requête échoue vite,
 *   le HomepageCacheService catche et tombe en fallback DB. Pas de boucle silencieuse.
 * - Si REDIS_HOST n'est pas défini, on retourne null : le cache est désactivé proprement.
 */
export const REDIS_PROVIDER: Provider = {
  provide: REDIS_CLIENT,
  useFactory: (): RedisClient => {
    const logger = new Logger('HomepageRedis');
    const host = process.env.REDIS_HOST;
    const port = process.env.REDIS_PORT ? Number(process.env.REDIS_PORT) : 6379;

    if (!host) {
      logger.warn(
        'REDIS_HOST non défini — le cache homepage est désactivé (fallback DB).',
      );
      return null;
    }

    const client = new Redis({
      host,
      port,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      // Pas de reconnect bruyant en boucle quand Redis est down.
      retryStrategy: (times) => Math.min(times * 200, 2000),
    });

    client.on('error', (err: Error) => {
      logger.warn(`Redis indisponible: ${err.message}`);
    });

    return client;
  },
};
