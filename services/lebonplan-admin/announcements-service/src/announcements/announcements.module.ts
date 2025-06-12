import { MiddlewareConsumer, Module, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementsController } from './announcements.controller';
import { KafkaService } from '../common/kafka/kafka.service';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';
import { AnnouncementConsumer } from './events/announcement.consumer';
import { MinioService } from '../common/minio/minio.service';
import { OptionalDverifyMiddleware } from '../common/middleware/optional-dverify.middleware';
import { UserUpdatedHandler } from './events/user-updated.handler';
import { KafkaModule } from '../common/kafka/kafka.module';

@Module({
  imports: [KafkaModule],
  controllers: [AnnouncementsController],
  providers: [
    AnnouncementsService,
    PrismaClient,
    ElasticsearchService,
    AnnouncementConsumer,
    MinioService,
    UserUpdatedHandler,
  ],
  exports: [AnnouncementsService],
})
export class AnnouncementsModule implements OnModuleInit {
  constructor(
    private readonly kafkaService: KafkaService,
    private readonly userUpdatedHandler: UserUpdatedHandler,
  ) {}

  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OptionalDverifyMiddleware).forRoutes('*');
  }

  onModuleInit() {
    this.kafkaService.registerHandler('USER_UPDATED', (payload) =>
      this.userUpdatedHandler.handle(payload),
    );
  }
}
