import { Test, TestingModule } from '@nestjs/testing';
import { AnnouncementsService } from '../announcements.service';
import { PrismaClient, Announcement } from '@prisma/client';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { createMock } from '@golevelup/ts-jest';
import { KafkaService } from '../../common/kafka/kafka.service';
import { ElasticsearchService } from '../../common/elasticsearch/elasticsearch.service';
import { MinioService } from '../../common/minio/minio.service';
import { CreateAnnouncementDto } from '../dtos/create-announcement.dto';

describe('AnnouncementsService', () => {
  let service: AnnouncementsService;
  let prisma: PrismaClient;
  let kafkaService: KafkaService;
  let elasticsearchService: ElasticsearchService;

  const mockCategory = {
    id: '60d5ec4f8f1d2c6f8f1d2c6f',
    name: 'Tech',
    parentId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const dto: CreateAnnouncementDto = {
    categoryId: 'validCategoryId',
    title: 'New announcement',
    description: 'A detailed description of the announcement',
    price: 500,
    condition: 'new',
    location: 'Paris',
    city: 'Paris',
    district: 'Montmartre',
    brand: 'BrandName',
    stockQuantity: 10,
    userId: 123,
    about: [],
  };

  const mockAnnouncement: Announcement = {
    id: '1',
    title: 'Test Announcement',
    description: 'A detailed description of the announcement',
    price: 500,
    condition: 'new',
    location: 'Paris',
    city: 'Paris',
    district: 'Montmartre',
    brand: 'BrandName',
    stockQuantity: 10,
    userId: 123,
    about: [],
    images: [],
    viewCount: 0,
    interactionCount: 0,
    categoryId: 'validCategoryId',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnnouncementsService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
        { provide: KafkaService, useValue: createMock<KafkaService>() },
        {
          provide: ElasticsearchService,
          useValue: createMock<ElasticsearchService>(),
        },
        { provide: MinioService, useValue: createMock<MinioService>() },
      ],
    }).compile();

    service = module.get<AnnouncementsService>(AnnouncementsService);
    prisma = module.get(PrismaClient);
    kafkaService = module.get(KafkaService);
    elasticsearchService = module.get(ElasticsearchService);
  });

  /**
   * ✅ Test de `findOne()`
   */
  it('should return an announcement if found', async () => {
    jest
      .spyOn(prisma.announcement, 'findUnique')
      .mockResolvedValue(mockAnnouncement);
    jest
      .spyOn<any, any>(service as any, 'getActivePromotionTypes')
      .mockResolvedValue([]);

    const result = await service.findOne(mockAnnouncement.id);

    expect(result.data).toEqual({
      ...mockAnnouncement,
      hasActivePromotion: false,
      activePromotionTypes: [],
    });

    expect(prisma.announcement.findUnique).toHaveBeenCalledWith({
      where: { id: mockAnnouncement.id },
    });
  });

  it('should throw NotFoundException if announcement is not found', async () => {
    jest.spyOn(prisma.announcement, 'findUnique').mockResolvedValue(null);

    await expect(service.findOne('invalid-id')).rejects.toThrow(
      NotFoundException,
    );

    expect(prisma.announcement.findUnique).toHaveBeenCalledWith({
      where: { id: 'invalid-id' },
    });
  });

  /**
   * ✅ Test de `create()`
   */
  it('should create an announcement and publish an event', async () => {
    const createDto = { ...dto, categoryId: mockCategory.id };

    jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(mockCategory);
    jest
      .spyOn(prisma.announcement, 'create')
      .mockResolvedValue(mockAnnouncement);
    jest.spyOn(kafkaService, 'sendMessage').mockResolvedValue(undefined);

    const result = await service.create(createDto);

    expect(result).toEqual(mockAnnouncement);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(kafkaService.sendMessage).toHaveBeenCalledWith('announcements', {
      event: 'AnnouncementCreated',
      payload: { ...mockAnnouncement, category: mockCategory },
    });
  });

  it('should throw BadRequestException if categoryId is invalid', async () => {
    jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(null);
    await expect(service.create(dto)).rejects.toThrow(BadRequestException);
  });

  /**
   * ✅ Test de `update()`
   */
  it('should update an existing announcement', async () => {
    const dto = { title: 'Updated Announcement' };
    const updatedAnnouncement = { ...mockAnnouncement, title: dto.title };

    jest
      .spyOn(prisma.announcement, 'findUnique')
      .mockResolvedValue(mockAnnouncement);
    jest
      .spyOn(prisma.announcement, 'update')
      .mockResolvedValue(updatedAnnouncement);

    const result = await service.update(mockAnnouncement.id, dto);

    expect(result).toEqual(updatedAnnouncement);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(kafkaService.sendMessage).toHaveBeenCalledWith('announcements', {
      event: 'AnnouncementUpdated',
      payload: updatedAnnouncement,
    });
  });

  /**
   * ✅ Test de `remove()`
   */
  it('should remove an announcement', async () => {
    jest
      .spyOn(prisma.announcement, 'findUnique')
      .mockResolvedValue(mockAnnouncement);
    jest
      .spyOn(prisma.announcement, 'delete')
      .mockResolvedValue(mockAnnouncement);

    const result = await service.remove(mockAnnouncement.id);

    expect(result).toEqual(true);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(kafkaService.sendMessage).toHaveBeenCalledWith('announcements', {
      event: 'AnnouncementDeleted',
      payload: { id: mockAnnouncement.id },
    });
  });

  /**
   * ✅ Test de `search()`
   */
  it('should search announcements via Elasticsearch', async () => {
    const mockSearchResults = {
      results: [],
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    };

    jest
      .spyOn(elasticsearchService, 'searchAnnouncements')
      .mockResolvedValue(mockSearchResults);

    const result = await service.search('query', 1, 10);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(elasticsearchService.searchAnnouncements).toHaveBeenCalledWith(
      'query',
      1,
      10,
    );
    expect(result).toEqual(mockSearchResults);
  });

  /**
   * ✅ Test de `recommended()`
   */
  it('should return announcements ordered by interactions', async () => {
    const announcements = [
      { ...mockAnnouncement, id: 'a1', interactionCount: 5 } as Announcement,
      { ...mockAnnouncement, id: 'a2', interactionCount: 3 } as Announcement,
    ];

    jest
      .spyOn(prisma.announcement, 'findMany')
      .mockResolvedValue(announcements);

    const result = await service.recommended(10);

    expect(prisma.announcement.findMany).toHaveBeenCalledWith({
      orderBy: { interactionCount: 'desc' },
      take: 10,
      include: { category: true },
    });
    expect(result).toEqual(announcements);
  });
});
