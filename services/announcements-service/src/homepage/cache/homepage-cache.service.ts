import { Inject, Injectable, Logger } from '@nestjs/common';
import { REDIS_CLIENT, RedisClient } from './redis.provider';

/**
 * Cache léger pour la homepage.
 *
 * Conventions:
 * - Toutes les clés sont versionnées (suffixe `:v1`) pour permettre une invalidation
 *   globale future via simple bump de version dans le code, sans toucher Redis.
 * - Toute panne Redis est traitée comme un MISS (jamais une erreur HTTP).
 * - L'invalidation supprime les deux clés (carousel + homepage agrégée) en parallèle.
 */
@Injectable()
export class HomepageCacheService {
  private readonly logger = new Logger(HomepageCacheService.name);

  static readonly KEY_CAROUSEL = 'homepage:carousel:v1';
  static readonly KEY_HOMEPAGE = 'homepage:data:v1';
  static readonly KEY_HOMEPAGE_SECTIONS = 'homepage:sections:v1';
  static readonly DEFAULT_TTL_SECONDS = 120;

  constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisClient) {}

  /**
   * Lit une valeur cache. Renvoie null en cas d'absence, d'erreur réseau ou d'erreur de parsing
   * — l'appelant doit toujours considérer null comme un MISS et recharger depuis la source.
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.redis) return null;

    try {
      const raw = await this.redis.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch (err) {
      this.logger.warn(
        `Cache GET échoué (${key}): ${(err as Error).message} — fallback DB.`,
      );
      return null;
    }
  }

  /** Écrit une valeur avec TTL. Échec silencieux : ne casse jamais la requête en cours. */
  async set<T>(
    key: string,
    value: T,
    ttlSeconds: number = HomepageCacheService.DEFAULT_TTL_SECONDS,
  ): Promise<void> {
    if (!this.redis) return;

    try {
      await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (err) {
      this.logger.warn(
        `Cache SET échoué (${key}): ${(err as Error).message} — la valeur ne sera pas mise en cache.`,
      );
    }
  }

  /** Invalide toutes les clés homepage en parallèle. Appelé sur chaque mutation admin. */
  async invalidateAll(): Promise<void> {
    if (!this.redis) return;

    try {
      await this.redis.del(
        HomepageCacheService.KEY_CAROUSEL,
        HomepageCacheService.KEY_HOMEPAGE,
        HomepageCacheService.KEY_HOMEPAGE_SECTIONS,
      );
    } catch (err) {
      this.logger.warn(
        `Invalidation cache échouée: ${(err as Error).message} — TTL prendra le relais.`,
      );
    }
  }
}
