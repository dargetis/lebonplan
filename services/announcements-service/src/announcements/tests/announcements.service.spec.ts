import { Test, TestingModule } from '@nestjs/testing';
import { AnnouncementsService } from '../announcements.service';
import { PrismaClient } from '@generated/prisma';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { createMock } from '@golevelup/ts-jest';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { STORAGE, createStorageRegistry } from '@lebonplan/shared-storage';
import { ElasticsearchService } from '../../common/elasticsearch/elasticsearch.service';
import { CreateAnnouncementDto } from '../dtos/create-announcement.dto';
import { PromotionsService } from '../promotions/promotions.service';
import { PriceDisplayService } from '../price-display.service';
import { ExtendedAuthPayload } from '../common/interfaces/extended-auth-payload.interface';

describe('AnnouncementsService', () => {
  let service: AnnouncementsService;
  let prisma: PrismaClient;
  let kafkaProducer: KafkaProducerService;
  let elasticsearchService: ElasticsearchService;
  let priceDisplayService: PriceDisplayService;
  const mockAnnouncementId = '507f1f77bcf86cd799439011';

  const buildMockPriceDisplay = (announcement: any) => ({
    displayPrice: announcement.price,
    finalPrice: announcement.price,
    sellerReceives: announcement.price,
    commission: 0,
    commissionPercentage: 0,
    inputPrice: announcement.price,
    inputDiscountAmount: announcement.discount || 0,
    originalPrice: announcement.price,
    discountedInputPrice: announcement.price,
    originalDisplayPrice: announcement.price,
    displayDiscountAmount: 0,
    discountPercentage: 0,
    discount: announcement.discount || 0,
    priceDisplayMode: announcement.priceDisplayMode || 'without_commission',
  });

  const mockCategory = {
    id: '60d5ec4f8f1d2c6f8f1d2c6f',
    name: 'Tech',
    description: null,
    image: null,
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
    city: 'Paris',
    district: 'Montmartre',
    brand: 'BrandName',
    stockQuantity: 10,
    depositAddressId: '000000000000000000000001',
  };

  const mockAnnouncement = {
    id: mockAnnouncementId,
    title: 'Test Announcement',
    description: 'A detailed description of the announcement',
    fullDescription: 'A detailed description of the announcement',
    price: 500,
    discount: 0,
    condition: 'new',
    conditionRate: null,
    city: 'Paris',
    district: 'Montmartre',
    brand: 'BrandName',
    stockQuantity: 10,
    tags: [],
    images: [],
    rate: 0,
    rateCount: 0,
    viewCount: 0,
    interactionCount: 0,
    cartCount: 0,
    categoryId: 'validCategoryId',
    depositAddressId: '000000000000000000000001',
    preferredRelayPointIds: [],
    weightGrams: null,
    lengthCm: null,
    thicknessCm: null,
    freeDelivery: false,
    acceptHandDelivery: false,
    acceptLogisticsDelivery: true,
    currency: 'XAF',
    priceDisplayMode: 'without_commission',
    seller: {
      id: 123,
      username: 'testuser',
      email: 'test@example.com',
      rate: 0,
      rateCount: 0,
      profilePicture: null,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnnouncementsService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
        { provide: KafkaProducerService, useValue: createMock<KafkaProducerService>() },
        {
          provide: ElasticsearchService,
          useValue: createMock<ElasticsearchService>(),
        },
        { provide: PromotionsService, useValue: createMock<PromotionsService>() },
        { provide: PriceDisplayService, useValue: createMock<PriceDisplayService>() },
        {
          provide: STORAGE,
          useValue: createStorageRegistry({
            disks: [
              {
                name: 'media',
                driver: 'local',
                root: 'tmp/test-announcements-media',
                visibility: 'public',
              },
            ],
          }),
        },
      ],
    }).compile();

    service = module.get<AnnouncementsService>(AnnouncementsService);
    prisma = module.get(PrismaClient);
    kafkaProducer = module.get(KafkaProducerService);
    elasticsearchService = module.get(ElasticsearchService);
    priceDisplayService = module.get(PriceDisplayService);

    jest
      .spyOn(priceDisplayService, 'calculateDisplayPriceForAnnouncement')
      .mockImplementation(async (announcement: any) => ({
        ...announcement,
        priceDisplay: buildMockPriceDisplay(announcement),
      }));

    jest
      .spyOn(priceDisplayService, 'calculateDisplayPricesForAnnouncements')
      .mockImplementation(async (announcements: any[]) =>
        announcements.map((announcement) => ({
          ...announcement,
          priceDisplay: buildMockPriceDisplay(announcement),
        }))
      );
  });

  /**
   * ✅ Test de `findOne()`
   */
  it('should return an announcement if found', async () => {
    jest
      .spyOn(prisma.announcement, 'findUnique')
      .mockResolvedValue(mockAnnouncement as any);
    jest
      .spyOn<any, any>(service as any, 'getActivePromotionTypes')
      .mockResolvedValue([]);

    const result = await service.findOne(mockAnnouncement.id);

    expect(result.data).toEqual({
      ...mockAnnouncement,
      priceDisplay: buildMockPriceDisplay(mockAnnouncement),
      isFavorite: false,
      hasActivePromotion: false,
      activePromotionTypes: [],
    });

    expect(prisma.announcement.findUnique).toHaveBeenCalledWith({
      where: { id: mockAnnouncement.id },
      include: { category: true },
    });
  });

  it('should throw NotFoundException if announcement is not found', async () => {
    jest.spyOn(prisma.announcement, 'findUnique').mockResolvedValue(null);

    const missingAnnouncementId = '507f1f77bcf86cd799439012';

    await expect(service.findOne(missingAnnouncementId)).rejects.toThrow(
      NotFoundException,
    );

    expect(prisma.announcement.findUnique).toHaveBeenCalledWith({
      where: { id: missingAnnouncementId },
      include: { category: true },
    });
  });

  /**
   * ✅ Test de `create()`
   */
  it('should create an announcement and publish an event', async () => {
    const createDto = { ...dto, categoryId: mockCategory.id };
    const mockUser: ExtendedAuthPayload = {
      id: 123,
      username: 'testuser',
      email: 'test@example.com',
      rate: 0,
      rateCount: 0,
      profilePicture: '',
      roles: [],
      purpose: 'auth',
    };

    jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(mockCategory);
    jest
      .spyOn(prisma.announcement, 'create')
      .mockResolvedValue(mockAnnouncement as any);
    jest.spyOn(kafkaProducer, 'emit').mockResolvedValue(undefined);

    const result = await service.create(createDto, mockUser);

    expect(result.data).toEqual({
      ...mockAnnouncement,
      priceDisplay: buildMockPriceDisplay(mockAnnouncement),
    });

    expect(kafkaProducer.emit).toHaveBeenCalled();
  });

  it('should create a manual-only announcement without deposit address', async () => {
    const createDto: CreateAnnouncementDto = {
      ...dto,
      categoryId: mockCategory.id,
      depositAddressId: undefined,
      acceptHandDelivery: true,
      acceptLogisticsDelivery: false,
    };
    const createdManualAnnouncement = {
      ...mockAnnouncement,
      acceptHandDelivery: true,
      acceptLogisticsDelivery: false,
      depositAddressId: null,
    };
    const mockUser: ExtendedAuthPayload = {
      id: 123,
      username: 'testuser',
      email: 'test@example.com',
      rate: 0,
      rateCount: 0,
      profilePicture: '',
      roles: [],
      purpose: 'auth',
    };

    jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(mockCategory);
    jest
      .spyOn(prisma.announcement, 'create')
      .mockResolvedValue(createdManualAnnouncement as any);
    jest.spyOn(kafkaProducer, 'emit').mockResolvedValue(undefined);

    const result = await service.create(createDto, mockUser);

    expect(result.data).toEqual({
      ...createdManualAnnouncement,
      priceDisplay: buildMockPriceDisplay(createdManualAnnouncement),
    });
  });

  it('should reject an announcement without any fulfillment mode', async () => {
    const createDto: CreateAnnouncementDto = {
      ...dto,
      categoryId: mockCategory.id,
      depositAddressId: undefined,
      acceptHandDelivery: false,
      acceptLogisticsDelivery: false,
    };
    const mockUser: ExtendedAuthPayload = {
      id: 123,
      username: 'testuser',
      email: 'test@example.com',
      rate: 0,
      rateCount: 0,
      profilePicture: '',
      roles: [],
      purpose: 'auth',
    };

    jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(mockCategory);

    await expect(service.create(createDto, mockUser)).rejects.toThrow(
      new BadRequestException('Au moins un mode de remise doit être activé.'),
    );
  });

  it('should throw BadRequestException if categoryId is invalid', async () => {
    const mockUser: ExtendedAuthPayload = {
      id: 123,
      username: 'testuser',
      email: 'test@example.com',
      rate: 0,
      rateCount: 0,
      profilePicture: '',
      roles: [],
      purpose: 'auth',
    };
    jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(null);
    await expect(service.create(dto, mockUser)).rejects.toThrow(
      new BadRequestException('Invalid categoryId format.'),
    );
  });

  /**
   * ✅ Test de `update()`
   */
  it('should update an existing announcement', async () => {
    const dto = { title: 'Updated Announcement' };
    const updatedAnnouncement = { ...mockAnnouncement, title: dto.title };

    jest
      .spyOn(prisma.announcement, 'findUnique')
      .mockResolvedValue(mockAnnouncement as any);
    jest
      .spyOn(prisma.announcement, 'update')
      .mockResolvedValue(updatedAnnouncement as any);

    const result = await service.update(mockAnnouncement.id, dto);

    expect(result.data).toEqual({
      ...updatedAnnouncement,
      priceDisplay: buildMockPriceDisplay(updatedAnnouncement),
    });

    expect(kafkaProducer.emit).toHaveBeenCalled();
  });

  /**
   * ✅ Test de `remove()`
   */
  it('should remove an announcement', async () => {
    jest
      .spyOn(prisma.announcement, 'findUnique')
      .mockResolvedValue(mockAnnouncement as any);
    jest
      .spyOn(prisma.announcement, 'delete')
      .mockResolvedValue(mockAnnouncement as any);

    const result = await service.remove(mockAnnouncement.id);

    expect(result.data).toEqual({ id: mockAnnouncement.id });

    expect(kafkaProducer.emit).toHaveBeenCalled();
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
      { ...mockAnnouncement, id: 'a1', interactionCount: 5, category: mockCategory },
      { ...mockAnnouncement, id: 'a2', interactionCount: 3, category: mockCategory },
    ];

    jest
      .spyOn(prisma.announcement, 'findMany')
      .mockResolvedValue(announcements as any);
    jest
      .spyOn(prisma.favorite, 'findMany')
      .mockResolvedValue([]);
    jest
      .spyOn(prisma.promotion, 'findMany')
      .mockResolvedValue([]);

    const result = await service.recommended(10);

    expect(prisma.announcement.findMany).toHaveBeenCalledWith({
      orderBy: { interactionCount: 'desc' },
      take: 10,
      include: { category: true },
    });
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(2);
  });

  /**
   * ✅ Test de `updatePrice()`
   */
  it('should update the price of an announcement', async () => {
    const newPrice = 999;
    const updated = { ...mockAnnouncement, price: newPrice };

    jest.spyOn(prisma.announcement, 'update').mockResolvedValue(updated as any);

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

    jest.spyOn(prisma.announcement, 'update').mockResolvedValue(updated as any);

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

    jest.spyOn(prisma.announcement, 'update').mockResolvedValue(updated as any);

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
        .mockResolvedValue(mockAnnouncement as any);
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
        .mockResolvedValue(mockAnnouncement as any);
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
