import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
  private redisClient: Redis;

  constructor() {
    this.redisClient = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: +(process.env.REDIS_PORT || 6379),
    });
  }

  async setCode(key: string, code: string, ttlSeconds = 600): Promise<void> {
    await this.redisClient.set(`verification:${key}`, code, 'EX', ttlSeconds);
  }

  async getCode(key: string): Promise<string | null> {
    return this.redisClient.get(`verification:${key}`);
  }

  async deleteCode(key: string): Promise<void> {
    await this.redisClient.del(`verification:${key}`);
  }

  getClient(): Redis {
    return this.redisClient;
  }

  async onModuleDestroy() {
    await this.redisClient.quit();
  }
}
