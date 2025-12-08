import { Test, TestingModule } from '@nestjs/testing';
import { AnnouncementsController } from '../announcements.controller';
import { AnnouncementsService } from '../announcements.service';
import { CreateAnnouncementDto } from '../dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from '../dtos/update-announcement.dto';
import { SearchAnnouncementDto } from '../dtos/search-announcement.dto';
import { Readable } from 'stream';
import { createMock } from '@golevelup/ts-jest';
import { Announcement, PromotionType } from '@generated/prisma';
import { PromotionsService } from '../promotions/promotions.service';
import { AuthPayload } from '../../common/interfaces/auth-payload.interface';
import { CommissionService } from '../commission.service';

describe('AnnouncementsController', () => {
  let controller: AnnouncementsController;
  let service: AnnouncementsService;
  let promotionsService: PromotionsService;

  const mockCategory = {
    id: '60d5ec4f8f1d2c6f8f1d2c6f',
    name: 'Tech',
    parentId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockAnnouncement: Announcement = {
    id: '1',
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
    weight: null,
    length: null,
    thickness: null,
    freeDelivery: false,
    acceptHandDelivery: false,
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
      controllers: [AnnouncementsController],
      providers: [
        {
          provide: AnnouncementsService,
          useValue: createMock<AnnouncementsService>(),
        },
        {
          provide: PromotionsService,
          useValue: createMock<PromotionsService>(),
        },
        {
          provide: CommissionService,
          useValue: createMock<CommissionService>(),
        },
      ],
    }).compile();

    controller = module.get<AnnouncementsController>(AnnouncementsController);
    service = module.get<AnnouncementsService>(AnnouncementsService);
    promotionsService = module.get<PromotionsService>(PromotionsService);
  });

  describe('searchKeyword (GET /announcements/search)', () => {
    it('should call service.search with query, page and limit', async () => {
      const query = 'test';
      const page = 1;
      const limit = 10;
      const expectedResult = {
        results: [],
        total: 0,
        page,
        limit,
        totalPages: 1,
      };

      jest.spyOn(service, 'search').mockResolvedValue(expectedResult);

      const result = await controller.searchKeyword(query, page, limit);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.search).toHaveBeenCalledWith(query, page, limit);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('create (POST /announcements)', () => {
    it('should call service.create with dto and files', async () => {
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

      // Simuler des fichiers uploadés (les valeurs ici ne sont que pour le test)
      const files: Express.Multer.File[] = [
        {
          fieldname: 'images',
          originalname: 'image.png',
          encoding: '7bit',
          mimetype: 'image/png',
          size: 12345,
          buffer: Buffer.from(''),
          stream: Readable.from([]),
          destination: '',
          filename: '',
          path: '',
        },
      ];

      const mockUser = {
        id: 123,
        username: 'testuser',
        email: 'test@example.com',
        rate: 0,
        rateCount: 0,
        profilePicture: null,
      };

      // On définit l'objet attendu renvoyé par le service, qui est une ApiResponse
      const expectedResult = {
        statusCode: 201,
        message: 'Annonce créée avec succès',
        data: {
          id: '1',
          ...dto,
          images: ['uploadedImageUrl'],
          viewCount: 0,
          interactionCount: 0,
          cartCount: 0,
          rate: 0,
          rateCount: 0,
          discount: 0,
          fullDescription: dto.fullDescription || '',
          conditionRate: null,
          tags: dto.tags || [],
          weight: dto.weight || null,
          length: dto.length || null,
          thickness: dto.thickness || null,
          freeDelivery: dto.freeDelivery || false,
          acceptHandDelivery: dto.acceptHandDelivery || false,
          currency: dto.currency || 'XAF',
          priceDisplayMode: dto.priceDisplayMode || 'without_commission',
          preferredRelayPointIds: dto.preferredRelayPointIds || [],
          seller: mockUser,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      jest.spyOn(service, 'create').mockResolvedValue(expectedResult);

      const result = await controller.create(dto, mockUser, files);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.create).toHaveBeenCalledWith(dto, mockUser, files);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('getOne (GET /announcements/:id)', () => {
    it('should call service.findOne with id', async () => {
      const id = '1';
      const expectedResult = {
        data: { ...mockAnnouncement, hasActivePromotion: false, activePromotionTypes: [] },
      } as any;

      jest.spyOn(service, 'findOne').mockResolvedValue(expectedResult);

      const result = await controller.findOne(id);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.findOne).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('addImages (PATCH /announcements/images/:id)', () => {
    it('should call service.addImages with id and files', async () => {
      const id = '1';
      const files: Express.Multer.File[] = [
        {
          fieldname: 'images',
          originalname: 'image.png',
          encoding: '7bit',
          mimetype: 'image/png',
          size: 12345,
          buffer: Buffer.from(''),
          stream: Readable.from([]),
          destination: '',
          filename: '',
          path: '',
        },
      ];
      const expectedResult = {
        statusCode: 200,
        message: 'Images ajoutées avec succès',
        data: {
          ...mockAnnouncement,
          id,
          category: {
            ...mockCategory,
            description: null,
            image: null,
          },
          images: ['newImageUrl'],
        },
      };

      jest.spyOn(service, 'addImages').mockResolvedValue(expectedResult);

      const result = await controller.addImages(id, files);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.addImages).toHaveBeenCalledWith(id, files);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('update (PATCH /announcements/:id)', () => {
    it('should call service.update with id and dto', async () => {
      const id = '1';
      const dto: UpdateAnnouncementDto = { title: 'Updated Title' };
      const expectedResult = {
        statusCode: 200,
        message: 'Annonce mise à jour avec succès',
        data: { ...mockAnnouncement, title: 'Updated Title' },
      };

      jest.spyOn(service, 'update').mockResolvedValue(expectedResult);

      const result = await controller.update(id, dto);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.update).toHaveBeenCalledWith(id, dto);
      expect(result).toEqual(expectedResult);
      expect(result.data?.title).toEqual(dto.title);
      expect(result.data?.id).toEqual(id);
    });
  });

  describe('remove (DELETE /announcements/:id)', () => {
    it('should call service.remove with id', async () => {
      const id = '1';
      const expectedResult = {
        statusCode: 200,
        message: 'Annonce supprimée avec succès',
        data: { id },
      };

      jest.spyOn(service, 'remove').mockResolvedValue(expectedResult);

      const result = await controller.remove(id);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.remove).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('list (GET /announcements with query)', () => {
    it('should call service.list with query', async () => {
      const query: SearchAnnouncementDto = {
        keyword: 'test',
        page: 1,
        limit: 10,
      };
      const expectedResult = {
        results: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      jest.spyOn(service, 'list').mockResolvedValue(expectedResult);

      const result = await controller.list(query);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.list).toHaveBeenCalledWith(query, undefined);
      expect(result).toEqual(expectedResult);
    });
  });

  // updatePrice endpoint is commented out in controller
  // describe('updatePrice (PATCH /announcements/:id/price)', () => {
  //   it('should call service.updatePrice with id and newPrice', async () => {
  //     const id = '1';
  //     const newPrice = 600;
  //     const expectedResult = { ...mockAnnouncement, id, price: newPrice };

  //     jest.spyOn(service, 'updatePrice').mockResolvedValue(expectedResult);

  //     const result = await controller.updatePrice(id, newPrice);

  //     // eslint-disable-next-line @typescript-eslint/unbound-method
  //     expect(service.updatePrice).toHaveBeenCalledWith(id, newPrice);
  //     expect(result).toEqual(expectedResult);
  //   });
  // });

  describe('incrementView (PATCH /announcements/:id/view)', () => {
    it('should call service.incrementViewCount with id', async () => {
      const id = '1';
      const expectedResult = { ...mockAnnouncement, id, viewCount: 1 };

      jest
        .spyOn(service, 'incrementViewCount')
        .mockResolvedValue(expectedResult);

      const result = await controller.incrementView(id);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.incrementViewCount).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('incrementInteraction (PATCH /announcements/:id/interaction)', () => {
    it('should call service.incrementInteractionCount with id', async () => {
      const id = '1';
      const expectedResult = { ...mockAnnouncement, id, interactionCount: 1 };

      jest
        .spyOn(service, 'incrementInteractionCount')
        .mockResolvedValue(expectedResult);

      const result = await controller.incrementInteraction(id);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.incrementInteractionCount).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('recommended (GET /announcements/recommended)', () => {
    it('should call service.recommended with limit', async () => {
      const limit = 10;
      const expectedResult: any[] = [];

      jest.spyOn(service, 'recommended').mockResolvedValue(expectedResult);

      const result = await controller.recommended(limit);

      expect(service.recommended).toHaveBeenCalledWith(limit, undefined);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('promoted (GET /announcements/promoted)', () => {
    it('should call promotionsService.findActiveAnnouncements with type', async () => {
      const type = PromotionType.SPONSOR;
      const expected: Announcement[] = [];
      jest
        .spyOn(promotionsService, 'findActiveAnnouncements')
        .mockResolvedValue(expected);

       
      const result = await controller.promoted(type);

      expect(promotionsService.findActiveAnnouncements).toHaveBeenCalledWith(type);
      expect(result).toEqual(expected);
    });
  });
});
