import { Module } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { HomepageController } from './homepage.controller';
import { HomepageAdminController } from './homepage-admin.controller';
import { HomepageService } from './homepage.service';
import { HomepageCacheService } from './cache/homepage-cache.service';
import { REDIS_PROVIDER } from './cache/redis.provider';
import { PricingHttpService } from '../announcements/pricing.http.service';
import { PriceDisplayService } from '../announcements/price-display.service';

@Module({
  controllers: [HomepageController, HomepageAdminController],
  providers: [
    HomepageService,
    HomepageCacheService,
    REDIS_PROVIDER,
    PrismaClient,
    PricingHttpService,
    PriceDisplayService,
  ],
  exports: [HomepageService],
})
export class HomepageModule {}
