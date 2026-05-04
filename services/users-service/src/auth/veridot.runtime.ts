import { Logger, OnModuleDestroy } from '@nestjs/common';
import { AuthPayload } from '@lebonplan/shared-auth';
import { BasicConfigurer, Veridot } from '@veridot/core';
import { KafkaMetadataBroker } from '@veridot/kafka';
import {
  RedisLike,
  RedisRefreshTokenStore,
  RedisRevocationStore,
} from '@veridot/redis';
import { RedisService } from '../redis/redis.service';

function parseAudience(raw: string | undefined): string | string[] {
  const value = raw?.trim() || 'lebonplan-backend';
  const entries = value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  return entries.length <= 1 ? entries[0] : entries;
}

function toRedisLike(redis: ReturnType<RedisService['getClient']>): RedisLike {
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

export class UsersVeridotRuntime implements OnModuleDestroy {
  private readonly logger = new Logger(UsersVeridotRuntime.name);

  private constructor(
    public readonly veridot: Veridot,
    private readonly broker: KafkaMetadataBroker,
  ) {}

  public static async create(redisService: RedisService): Promise<UsersVeridotRuntime> {
    const brokers = (
      process.env.VDOT_KAFKA_BOOTSTRAP_SERVERS ??
      process.env.KAFKA_BOOTSTRAP_SERVERS ??
      process.env.KAFKA_BROKER ??
      '127.0.0.1:9092'
    )
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

    const broker = await KafkaMetadataBroker.of({
      clientId: 'users-service',
      brokers,
      topic:
        process.env.VDOT_TOKEN_VERIFIER_TOPIC ??
        process.env.DVERIFY_KAFKA_TOPIC ??
        'public_keys_topic',
      dbPath:
        process.env.VDOT_EMBEDDED_DATABASE_PATH ??
        process.env.DVERIFY_DB_PATH ??
        './veridot-keys',
      groupId:
        process.env.KAFKA_GROUP_ID ?? 'users-service-veridot-consumer',
    });

    const redis = redisService.getClient();
    const redisLike = toRedisLike(redis);
    const veridot = await Veridot.create({
      salt: process.env.VDOT_SALT!,
      hashPepper: process.env.VDOT_PEPPER!,
      metadataBroker: broker,
      refreshTokenStore: new RedisRefreshTokenStore(redisLike, {
        keyPrefix: 'lebonplan:veridot:rt',
      }),
      revocationStore: new RedisRevocationStore(redisLike, {
        keyPrefix: 'lebonplan:veridot:rev',
      }),
      expectedIssuer: process.env.VDOT_ISSUER ?? 'users-service',
      expectedAudience: parseAudience(process.env.VDOT_AUDIENCE),
      keyRotationMinutes: Number(
        process.env.VDOT_KEYS_ROTATION_MINUTES ?? '60',
      ),
    });

    return new UsersVeridotRuntime(veridot, broker);
  }

  public buildSessionConfigurer(
    payload: Pick<AuthPayload, 'id'>,
    ttlSeconds: number,
  ): BasicConfigurer {
    return new BasicConfigurer()
      .tracker(payload.id, process.env.VDOT_SALT!)
      .validity(ttlSeconds, 'seconds')
      .issuer(process.env.VDOT_ISSUER ?? 'users-service')
      .audience(parseAudience(process.env.VDOT_AUDIENCE));
  }

  public buildRefreshConfigurer(ttlSeconds: number): BasicConfigurer {
    return new BasicConfigurer()
      .validity(ttlSeconds, 'seconds')
      .issuer(process.env.VDOT_ISSUER ?? 'users-service')
      .audience(parseAudience(process.env.VDOT_AUDIENCE));
  }

  public buildResetPasswordConfigurer(ttlSeconds: number): BasicConfigurer {
    return new BasicConfigurer()
      .validity(ttlSeconds, 'seconds')
      .issuer(process.env.VDOT_ISSUER ?? 'users-service')
      .audience(parseAudience(process.env.VDOT_AUDIENCE));
  }

  public async onModuleDestroy(): Promise<void> {
    await this.veridot.shutdown();

    try {
      await this.broker.disconnect();
    } catch (error) {
      this.logger.warn(
        `Failed to disconnect Veridot Kafka broker: ${(error as Error).message}`,
      );
    }
  }
}
