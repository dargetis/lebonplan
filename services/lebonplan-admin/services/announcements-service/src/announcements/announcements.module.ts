// src/announcements/announcements.module.ts
import { MiddlewareConsumer, Module } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementsController } from './announcements.controller';
import { KafkaService } from '../common/kafka/kafka.service';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';
import { AnnouncementConsumer } from './events/announcement.consumer';
import { MinioService } from '../common/minio/minio.service';
import { OptionalDverifyMiddleware } from '../common/middleware/optional-dverify.middleware';

@Module({
  controllers: [AnnouncementsController],
  providers: [
    AnnouncementsService,
    PrismaClient,
    KafkaService,
    ElasticsearchService,
    AnnouncementConsumer,
    MinioService,
  ],
  exports: [AnnouncementsService],
})
export class AnnouncementsModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OptionalDverifyMiddleware).forRoutes('*');
  }
}
