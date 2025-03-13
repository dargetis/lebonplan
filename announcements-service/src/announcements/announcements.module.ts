// src/announcements/announcements.module.ts
import { Module } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementsController } from './announcements.controller';
import { KafkaService } from 'src/common/kafka/kafka.service';
import { ElasticsearchService } from 'src/common/elasticsearch/elasticsearch.service';
import { AnnouncementConsumer } from './events/announcement.consumer';
import { MinioService } from 'src/common/minio/minio.service';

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
