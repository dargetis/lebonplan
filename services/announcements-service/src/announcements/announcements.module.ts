import { Module } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementsController } from './announcements.controller';
import { DashboardController } from './dashboard.controller';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';
import { AnnouncementConsumer } from './events/announcement.consumer';
import { MinioService } from '../common/minio/minio.service';
import { PromotionsModule } from './promotions/promotions.module';
import { PromotionsService } from './promotions/promotions.service';
import { UserUpdatedHandler } from './events/user-updated.handler';
import { PriceDisplayService } from './price-display.service';
import { PricingHttpService } from './pricing.http.service';
import { AnnouncementsRpcController } from './announcements.rpc.controller';

@Module({
  imports: [PromotionsModule],
  controllers: [AnnouncementsController, DashboardController, AnnouncementConsumer, UserUpdatedHandler, AnnouncementsRpcController],
  providers: [
    AnnouncementsService,
    PrismaClient,
    ElasticsearchService,
    MinioService,
    PromotionsService,
    PricingHttpService,
    PriceDisplayService,
  ],
  exports: [AnnouncementsService, PromotionsService],
})
export class AnnouncementsModule {}
