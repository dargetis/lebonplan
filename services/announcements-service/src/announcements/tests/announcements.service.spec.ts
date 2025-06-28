import { Test, TestingModule } from '@nestjs/testing';
import { AnnouncementsService } from '../announcements.service';
import { PrismaClient } from '../../../generated/prisma';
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

  const mockAnnouncement = {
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
      { ...mockAnnouncement, id: 'a1', interactionCount: 5 },
      { ...mockAnnouncement, id: 'a2', interactionCount: 3 },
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

  /**
   * ✅ Test de `updatePrice()`
   */
  it('should update the price of an announcement', async () => {
    const newPrice = 999;
    const updated = { ...mockAnnouncement, price: newPrice };

    jest.spyOn(prisma.announcement, 'update').mockResolvedValue(updated);

    const result = await service.updatePrice(mockAnnouncement.id, newPrice);

    expect(prisma.announcement.update).toHaveBeenCalledWith({
      where: { id: mockAnnouncement.id },
      data: { price: newPrice },
    });
    expect(result).toEqual(updated);
  });

  /**
   * ✅ Test de `incrementViewCount()`
   */
  it('should increment the view count of an announcement', async () => {
    const updated = {
      ...mockAnnouncement,
      viewCount: mockAnnouncement.viewCount + 1,
    };

    jest.spyOn(prisma.announcement, 'update').mockResolvedValue(updated);

    const result = await service.incrementViewCount(mockAnnouncement.id);

    expect(prisma.announcement.update).toHaveBeenCalledWith({
      where: { id: mockAnnouncement.id },
      data: { viewCount: { increment: 1 } },
    });
    expect(result).toEqual(updated);
  });

  /**
   * ✅ Test de `incrementInteractionCount()`
   */
  it('should increment the interaction count of an announcement', async () => {
    const updated = {
      ...mockAnnouncement,
      interactionCount: mockAnnouncement.interactionCount + 1,
    };

    jest.spyOn(prisma.announcement, 'update').mockResolvedValue(updated);

    const result = await service.incrementInteractionCount(mockAnnouncement.id);

    expect(prisma.announcement.update).toHaveBeenCalledWith({
      where: { id: mockAnnouncement.id },
      data: { interactionCount: { increment: 1 } },
    });
    expect(result).toEqual(updated);
  });

  /**
   * ✅ Test de `toggleFavorite()`
   */
  describe('toggleFavorite', () => {
    it('should create a favorite if none exists', async () => {
      jest
        .spyOn(prisma.announcement, 'findUnique')
        .mockResolvedValue(mockAnnouncement);
      jest.spyOn(prisma.favorite, 'findFirst').mockResolvedValue(null);
      jest
        .spyOn(prisma.favorite, 'create')
        .mockResolvedValue({
          id: 'fav1',
          userId: 1,
          announcementId: mockAnnouncement.id,
          createdAt: new Date(),
        });

      const result = await service.toggleFavorite(1, mockAnnouncement.id);

      expect(prisma.favorite.create).toHaveBeenCalledWith({
        data: { userId: 1, announcementId: mockAnnouncement.id },
      });
      expect(result).toEqual({
        statusCode: 200,
        message: 'Annonce ajoutée aux favoris',
        data: { isFavorite: true },
      });
    });

    it('should remove the favorite if it exists', async () => {
      jest
        .spyOn(prisma.announcement, 'findUnique')
        .mockResolvedValue(mockAnnouncement);
      const existing = {
        id: 'fav1',
        userId: 1,
        announcementId: mockAnnouncement.id,
        createdAt: new Date(),
      };
      jest.spyOn(prisma.favorite, 'findFirst').mockResolvedValue(existing);
      jest.spyOn(prisma.favorite, 'delete').mockResolvedValue(existing);

      const result = await service.toggleFavorite(1, mockAnnouncement.id);

      expect(prisma.favorite.delete).toHaveBeenCalledWith({
        where: { id: existing.id },
      });
      expect(result).toEqual({
        statusCode: 200,
        message: 'Annonce retirée des favoris',
        data: { isFavorite: false },
      });
    });

    it('should throw NotFoundException if announcement is not found', async () => {
      jest.spyOn(prisma.announcement, 'findUnique').mockResolvedValue(null);

      await expect(service.toggleFavorite(1, 'bad')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
