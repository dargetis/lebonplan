// src/announcements/announcements.module.ts
import { Module } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AnnouncementsService } from './services/announcements.service';
import { AnnouncementsController } from './controllers/announcements.controller';
import { KafkaService } from '../common/kafka/kafka.service';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';
import { AnnouncementConsumer } from './events/announcement.consumer';
import { MinioService } from '../common/minio/minio.service';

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
export class AnnouncementsModule {}
