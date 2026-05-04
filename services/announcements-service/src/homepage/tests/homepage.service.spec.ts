import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CarouselTargetType, PrismaClient } from '@generated/prisma';
import { STORAGE } from '@lebonplan/shared-storage';
import { HomepageService } from '../homepage.service';
import { HomepageCacheService } from '../cache/homepage-cache.service';

/**
 * Stubs ciblés sur ce qu'utilise vraiment le service. Pas de vrai Prisma ni Redis :
 * la couche métier (validation, ordonnancement) est testée en isolation.
 */
const buildPrismaMock = () => ({
  carouselSlide: {
    create: jest.fn(),
    findMany: jest.fn().mockResolvedValue([]),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  announcement: {
    findMany: jest.fn().mockResolvedValue([]),
    groupBy: jest.fn().mockResolvedValue([]),
  },
  category: {
    findMany: jest.fn().mockResolvedValue([]),
  },
  promotion: {
    findMany: jest.fn().mockResolvedValue([]),
  },
});

const buildCacheMock = () => ({
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue(undefined),
  invalidateAll: jest.fn().mockResolvedValue(undefined),
});

const buildStorageMock = () => ({
  disk: jest.fn().mockReturnValue({
    write: jest.fn().mockResolvedValue(undefined),
    publicUrl: jest.fn().mockReturnValue('https://cdn.example.com/uploaded.png'),
  }),
});

describe('HomepageService', () => {
  let service: HomepageService;
  let prisma: ReturnType<typeof buildPrismaMock>;
  let cache: ReturnType<typeof buildCacheMock>;
  let storage: ReturnType<typeof buildStorageMock>;

  beforeEach(async () => {
    prisma = buildPrismaMock();
    cache = buildCacheMock();
    storage = buildStorageMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HomepageService,
        { provide: PrismaClient, useValue: prisma },
        { provide: HomepageCacheService, useValue: cache },
        { provide: STORAGE, useValue: storage },
      ],
    }).compile();

    service = module.get(HomepageService);
  });

  // ---------------------------------------------------------------------------
  // Validation métier (Create)
  // ---------------------------------------------------------------------------

  describe('createSlide — validation métier', () => {
    const baseDto = {
      imageUrl: 'https://cdn.example.com/img.png',
      targetType: CarouselTargetType.NONE,
    } as const;

    it('crée une slide NONE sans rattachement', async () => {
      prisma.carouselSlide.create.mockResolvedValue({
        ...baseSlideRow(),
        targetType: CarouselTargetType.NONE,
      });

      const result = await service.createSlide({ ...baseDto });

      expect(prisma.carouselSlide.create).toHaveBeenCalled();
      expect(cache.invalidateAll).toHaveBeenCalled();
      expect(result.targetType).toBe(CarouselTargetType.NONE);
    });

    it('crée une slide ANNOUNCEMENT avec exactement 1 annonce', async () => {
      prisma.carouselSlide.create.mockResolvedValue({
        ...baseSlideRow(),
        targetType: CarouselTargetType.ANNOUNCEMENT,
        announcementIds: ['507f1f77bcf86cd799439011'],
      });

      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.ANNOUNCEMENT,
          announcementIds: ['507f1f77bcf86cd799439011'],
        }),
      ).resolves.toBeDefined();
    });

    it('rejette une slide ANNOUNCEMENT avec plusieurs annonces', async () => {
      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.ANNOUNCEMENT,
          announcementIds: [
            '507f1f77bcf86cd799439011',
            '507f1f77bcf86cd799439012',
          ],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.carouselSlide.create).not.toHaveBeenCalled();
    });

    it('crée une slide ANNOUNCEMENTS avec >= 2 annonces', async () => {
      prisma.carouselSlide.create.mockResolvedValue({
        ...baseSlideRow(),
        targetType: CarouselTargetType.ANNOUNCEMENTS,
        announcementIds: [
          '507f1f77bcf86cd799439011',
          '507f1f77bcf86cd799439012',
        ],
      });

      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.ANNOUNCEMENTS,
          announcementIds: [
            '507f1f77bcf86cd799439011',
            '507f1f77bcf86cd799439012',
          ],
        }),
      ).resolves.toBeDefined();
    });

    it('rejette une slide ANNOUNCEMENTS avec une seule annonce', async () => {
      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.ANNOUNCEMENTS,
          announcementIds: ['507f1f77bcf86cd799439011'],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('crée une slide PROMOTION', async () => {
      prisma.carouselSlide.create.mockResolvedValue({
        ...baseSlideRow(),
        targetType: CarouselTargetType.PROMOTION,
        promotionId: '507f1f77bcf86cd799439013',
      });

      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.PROMOTION,
          promotionId: '507f1f77bcf86cd799439013',
        }),
      ).resolves.toBeDefined();
    });

    it('rejette une slide PROMOTION sans promotionId', async () => {
      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.PROMOTION,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejette une slide CATEGORY sans categoryId', async () => {
      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.CATEGORY,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejette une slide EXTERNAL_URL sans externalUrl', async () => {
      await expect(
        service.createSlide({
          ...baseDto,
          targetType: CarouselTargetType.EXTERNAL_URL,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejette si imageUrl manquant', async () => {
      await expect(
        service.createSlide({
          imageUrl: undefined as unknown as string,
          targetType: CarouselTargetType.NONE,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejette si startsAt >= endsAt', async () => {
      await expect(
        service.createSlide({
          ...baseDto,
          startsAt: '2026-06-10T00:00:00.000Z',
          endsAt: '2026-06-09T00:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejette displayOrder négatif', async () => {
      await expect(
        service.createSlide({ ...baseDto, displayOrder: -1 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ---------------------------------------------------------------------------
  // Update : validation appliquée à l'état FUSIONNÉ
  // ---------------------------------------------------------------------------

  describe('updateSlide', () => {
    it('rejette si la slide n\'existe pas', async () => {
      prisma.carouselSlide.findUnique.mockResolvedValue(null);
      await expect(service.updateSlide('missing', {})).rejects.toThrow(
        NotFoundException,
      );
    });

    it('valide la cohérence sur l\'état fusionné quand on change le targetType', async () => {
      // Existant : ANNOUNCEMENT avec 1 annonce.
      prisma.carouselSlide.findUnique.mockResolvedValue({
        ...baseSlideRow(),
        targetType: CarouselTargetType.ANNOUNCEMENT,
        announcementIds: ['507f1f77bcf86cd799439011'],
      });

      // On bascule en ANNOUNCEMENTS sans envoyer un nouveau tableau → l'ancien tableau (1 élément) ne respecte plus la règle.
      await expect(
        service.updateSlide('id1', {
          targetType: CarouselTargetType.ANNOUNCEMENTS,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ---------------------------------------------------------------------------
  // Public carousel : ordre + filtres temporels
  // ---------------------------------------------------------------------------

  describe('getPublicCarousel', () => {
    it('retourne uniquement les slides actives, triées (displayOrder ASC, createdAt DESC)', async () => {
      prisma.carouselSlide.findMany.mockResolvedValue([
        { ...baseSlideRow(), id: 'a', displayOrder: 0, createdAt: new Date('2026-01-02') },
        { ...baseSlideRow(), id: 'b', displayOrder: 0, createdAt: new Date('2026-01-01') },
        { ...baseSlideRow(), id: 'c', displayOrder: 1, createdAt: new Date('2026-01-03') },
      ]);

      const result = await service.getPublicCarousel();

      // On vérifie surtout que le bon `where` (isActive + plages temporelles) a été passé à Prisma.
      const findManyCall = prisma.carouselSlide.findMany.mock.calls[0][0];
      expect(findManyCall.where.isActive).toBe(true);
      expect(findManyCall.orderBy).toEqual([
        { displayOrder: 'asc' },
        { createdAt: 'desc' },
      ]);
      expect(result).toHaveLength(3);
    });

    it('utilise le cache quand il y a un HIT', async () => {
      cache.get.mockResolvedValueOnce([{ id: 'cached' } as never]);
      const result = await service.getPublicCarousel();
      expect(prisma.carouselSlide.findMany).not.toHaveBeenCalled();
      expect(result).toEqual([{ id: 'cached' }]);
    });

    it("écrit le cache après un MISS", async () => {
      const result = await service.getPublicCarousel();
      expect(cache.set).toHaveBeenCalledWith(
        HomepageCacheService.KEY_CAROUSEL,
        result,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Invalidation cache après mutation
  // ---------------------------------------------------------------------------

  describe('invalidations cache', () => {
    it('invalide le cache après création', async () => {
      prisma.carouselSlide.create.mockResolvedValue(baseSlideRow());
      await service.createSlide({
        imageUrl: 'https://cdn/x.png',
        targetType: CarouselTargetType.NONE,
      });
      expect(cache.invalidateAll).toHaveBeenCalledTimes(1);
    });

    it('invalide le cache après suppression', async () => {
      prisma.carouselSlide.findUnique.mockResolvedValue(baseSlideRow());
      prisma.carouselSlide.delete.mockResolvedValue(baseSlideRow());
      await service.deleteSlide('507f1f77bcf86cd799439011');
      expect(cache.invalidateAll).toHaveBeenCalled();
    });

    it('invalide le cache après activation', async () => {
      prisma.carouselSlide.findUnique.mockResolvedValue(baseSlideRow());
      prisma.carouselSlide.update.mockResolvedValue(baseSlideRow());
      await service.setActive('507f1f77bcf86cd799439011', true);
      expect(cache.invalidateAll).toHaveBeenCalled();
    });

    it('invalide le cache après reorder, même en cas d\'échec partiel', async () => {
      prisma.carouselSlide.update.mockRejectedValueOnce(new Error('boom'));
      // listSlides() est rappelé après reorder ; on lui fournit un retour sain.
      prisma.carouselSlide.findMany.mockResolvedValue([]);

      await expect(
        service.reorderSlides({
          items: [
            { id: '507f1f77bcf86cd799439011', displayOrder: 1 },
          ],
        }),
      ).rejects.toThrow();

      expect(cache.invalidateAll).toHaveBeenCalled();
    });
  });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function baseSlideRow() {
  return {
    id: '507f1f77bcf86cd799439010',
    title: null,
    subtitle: null,
    description: null,
    imageUrl: 'https://cdn.example.com/img.png',
    mobileImageUrl: null,
    backgroundImageUrl: null,
    displayOrder: 0,
    isActive: true,
    targetType: CarouselTargetType.NONE,
    announcementIds: [],
    promotionId: null,
    categoryId: null,
    externalUrl: null,
    startsAt: null,
    endsAt: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  };
}
