import { MiddlewareConsumer, Module, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementsController } from './announcements.controller';
import { KafkaService } from '../common/kafka/kafka.service';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';
import { AnnouncementConsumer } from './events/announcement.consumer';
import { MinioService } from '../common/minio/minio.service';
import { PromotionsModule } from './promotions/promotions.module';
import { PromotionsService } from './promotions/promotions.service';
import { OptionalDverifyMiddleware } from '../common/middleware/optional-dverify.middleware';
import { UserUpdatedHandler } from './events/user-updated.handler';
import { KafkaModule } from '../common/kafka/kafka.module';
import { CommissionService } from './commission.service';

@Module({
  imports: [KafkaModule, PromotionsModule],
  controllers: [AnnouncementsController],
  providers: [
    AnnouncementsService,
    PrismaClient,
    ElasticsearchService,
    AnnouncementConsumer,
    MinioService,
    UserUpdatedHandler,
    PromotionsService,
    CommissionService,
  ],
  exports: [AnnouncementsService, PromotionsService],
})
export class AnnouncementsModule implements OnModuleInit {
  constructor(
    private readonly kafkaService: KafkaService,
    private readonly userUpdatedHandler: UserUpdatedHandler,
  ) { }

  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OptionalDverifyMiddleware).forRoutes('*');
  }

  onModuleInit() {
    this.kafkaService.registerHandler('USER_UPDATED', (payload) =>
      this.userUpdatedHandler.handle(payload),
    );
  }
}
