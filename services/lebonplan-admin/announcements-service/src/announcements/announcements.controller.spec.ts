import { Test, TestingModule } from '@nestjs/testing';
import { AnnouncementsController } from './announcements.controller';
import { AnnouncementsService } from './announcements.service';
import { PrismaClient } from '@prisma/client';
import { KafkaService } from '../common/kafka/kafka.service';
import { MinioService } from '../common/minio/minio.service';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';

describe('AnnouncementsController', () => {
  let controller: AnnouncementsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnnouncementsController],
      providers: [
        AnnouncementsService,
        { provide: PrismaClient, useValue: {} },
        { provide: KafkaService, useValue: {} },
        { provide: MinioService, useValue: {} },
        { provide: ElasticsearchService, useValue: {} },
      ],
    }).compile();

    controller = module.get<AnnouncementsController>(AnnouncementsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
