import { MiddlewareConsumer, Module } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementsController } from './announcements.controller';
import { DashboardController } from './dashboard.controller';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';
import { AnnouncementConsumer } from './events/announcement.consumer';
import { MinioService } from '../common/minio/minio.service';
import { PromotionsModule } from './promotions/promotions.module';
import { PromotionsService } from './promotions/promotions.service';
import { OptionalDverifyMiddleware } from '../common/middleware/optional-dverify.middleware';
import { UserUpdatedHandler } from './events/user-updated.handler';
import { CommissionService } from './commission.service';
import { PriceDisplayService } from './price-display.service';

@Module({
  imports: [PromotionsModule],
  controllers: [AnnouncementsController, DashboardController, AnnouncementConsumer, UserUpdatedHandler],
  providers: [
    AnnouncementsService,
    PrismaClient,
    ElasticsearchService,
    MinioService,
    PromotionsService,
    CommissionService,
    PriceDisplayService,
  ],
  exports: [AnnouncementsService, PromotionsService],
})
export class AnnouncementsModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OptionalDverifyMiddleware).forRoutes('*');
  }
}
