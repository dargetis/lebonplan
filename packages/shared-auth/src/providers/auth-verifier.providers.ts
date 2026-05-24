import { Logger, OnModuleDestroy, Provider } from '@nestjs/common';
import { VeridotVerifier } from '@veridot/core';
import { KafkaMetadataBroker } from '@veridot/kafka';
import { RedisLike, RedisRevocationStore } from '@veridot/redis';
import Redis from 'ioredis';
import { AUTH_RUNTIME_TOKEN, AUTH_VERIFIER_TOKEN } from '../constants';
import { parseAudience } from '../utils/auth-payload.util';

export interface AuthVerifierProviderOptions {
  serviceName: string;
  expectedIssuer?: string;
  expectedAudience?: string | string[];
}

function toRedisLike(redis: Redis): RedisLike {
  const client = redis as any;

  return {
    set: (key, value, ...args) => client.set(key, value, ...args),
    get: (key) => client.get(key),
    del: (...keys) => client.del(...keys),
    expire: (key, seconds) => client.expire(key, seconds),
    exists: (...keys) => client.exists(...keys),
    scan: (cursor, ...args) => client.scan(cursor, ...args),
    smembers: (key) => client.smembers(key),
    sadd: (key, ...members) => client.sadd(key, ...members),
    srem: (key, ...members) => client.srem(key, ...members),
    scard: (key) => client.scard(key),
    pipeline: () => {
      const pipeline = client.pipeline();
      return {
        set: (...args: unknown[]) => pipeline.set(...args),
        sadd: (...args: unknown[]) => pipeline.sadd(...args),
        expire: (...args: unknown[]) => pipeline.expire(...args),
        exec: () => pipeline.exec(),
      };
    },
    ping: () => client.ping(),
  };
}

class VeridotAuthRuntime implements OnModuleDestroy {
  private readonly logger = new Logger(VeridotAuthRuntime.name);

  private constructor(
    public readonly verifier: VeridotVerifier,
    private readonly broker: KafkaMetadataBroker,
    private readonly redis?: Redis,
  ) {}

  public static async create(
    options: AuthVerifierProviderOptions,
  ): Promise<VeridotAuthRuntime> {
    const brokers = (
      process.env.VDOT_KAFKA_BOOTSTRAP_SERVERS ??
      process.env.KAFKA_BOOTSTRAP_SERVERS ??
      process.env.KAFKA_BROKER ??
      '127.0.0.1:9092'
    )
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

    const dbPath =
      process.env.VDOT_EMBEDDED_DATABASE_PATH ??
      process.env.DVERIFY_DB_PATH ??
      './veridot-keys';

    // Dédié à Veridot — NE PAS réutiliser KAFKA_GROUP_ID du microservice Nest :
    // même groupe que le consumer RPC Kafka → rééquilibrages foireux, partitions
    // mal assignées, embedded DB sans clés → TOKEN_KEY_NOT_FOUND / « token invalide »
    // alors que les autres services répondent encore (timing ou ordre de démarrage).
    const veridotGroupId =
      process.env.VDOT_KAFKA_GROUP_ID ??
      `${options.serviceName}-veridot-consumer`;

    const broker = await KafkaMetadataBroker.of({
      clientId: options.serviceName,
      brokers,
      topic:
        process.env.VDOT_TOKEN_VERIFIER_TOPIC ??
        process.env.DVERIFY_KAFKA_TOPIC ??
        'public_keys_topic',
      dbPath,
      groupId: veridotGroupId,
    });

    const redisHost = process.env.REDIS_HOST;
    const redisPort = Number(process.env.REDIS_PORT ?? '6379');
    const redis =
      redisHost && Number.isFinite(redisPort)
        ? new Redis({ host: redisHost, port: redisPort })
        : undefined;
    const redisLike = redis ? toRedisLike(redis) : undefined;

    const verifier = await VeridotVerifier.create({
      metadataBroker: broker,
      revocationStore: redisLike
        ? new RedisRevocationStore(redisLike, {
            keyPrefix: 'lebonplan:veridot:rev',
          })
        : undefined,
      expectedIssuer:
        options.expectedIssuer ??
        process.env.VDOT_ISSUER ??
        'users-service',
      expectedAudience:
        options.expectedAudience ??
        parseAudience(process.env.VDOT_AUDIENCE),
    });

    return new VeridotAuthRuntime(verifier, broker, redis);
  }

  public async onModuleDestroy(): Promise<void> {
    await this.verifier.shutdown();
    await this.broker.disconnect();

    if (this.redis) {
      try {
        await this.redis.quit();
      } catch (error) {
        this.logger.warn(
          `Failed to close Veridot Redis client: ${(error as Error).message}`,
        );
      }
    }
  }
}

export function createAuthVerifierProviders(
  options: AuthVerifierProviderOptions,
): Provider[] {
  return [
    {
      provide: AUTH_RUNTIME_TOKEN,
      useFactory: async () => VeridotAuthRuntime.create(options),
    },
    {
      provide: AUTH_VERIFIER_TOKEN,
      useFactory: (runtime: VeridotAuthRuntime) => runtime.verifier,
      inject: [AUTH_RUNTIME_TOKEN],
    },
  ];
}
