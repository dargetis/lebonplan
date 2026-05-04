import { Module } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { HomepageController } from './homepage.controller';
import { HomepageAdminController } from './homepage-admin.controller';
import { HomepageService } from './homepage.service';
import { HomepageCacheService } from './cache/homepage-cache.service';
import { REDIS_PROVIDER } from './cache/redis.provider';

@Module({
  controllers: [HomepageController, HomepageAdminController],
  providers: [HomepageService, HomepageCacheService, REDIS_PROVIDER, PrismaClient],
  exports: [HomepageService],
})
export class HomepageModule {}
