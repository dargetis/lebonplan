import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Announcement,
  CarouselSlide,
  CarouselTargetType,
  PrismaClient,
  Prisma,
  PromotionStatus,
} from '@generated/prisma';
import { CreateCarouselSlideDto } from './dtos/create-carousel-slide.dto';
import { UpdateCarouselSlideDto } from './dtos/update-carousel-slide.dto';
import { ReorderCarouselSlidesDto } from './dtos/reorder-carousel-slides.dto';
import {
  CarouselAnnouncementSummaryDto,
  CarouselSlideResponseDto,
} from './dtos/carousel-slide-response.dto';
import {
  HomepageCategoryDto,
  HomepageFeaturedAnnouncementDto,
  HomepagePromotionDto,
  HomepageResponseDto,
} from './dtos/homepage-response.dto';
import { HomepageCacheService } from './cache/homepage-cache.service';

/** Champs minimaux à charger pour les annonces du carousel (payload léger). */
const ANNOUNCEMENT_LIGHT_SELECT = {
  id: true,
  title: true,
  price: true,
  currency: true,
  city: true,
  district: true,
  images: true,
  stockQuantity: true,
} satisfies Prisma.AnnouncementSelect;

type LightAnnouncement = Pick<
  Announcement,
  'id' | 'title' | 'price' | 'currency' | 'city' | 'district' | 'images' | 'stockQuantity'
>;

@Injectable()
export class HomepageService {
  private readonly logger = new Logger(HomepageService.name);

  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: HomepageCacheService,
  ) {}

  // ---------------------------------------------------------------------------
  // PUBLIC ENDPOINTS
  // ---------------------------------------------------------------------------

  /** Slides actives, hydratées avec leurs annonces, prêtes pour le rendu frontend. */
  async getPublicCarousel(): Promise<CarouselSlideResponseDto[]> {
    const cached = await this.cache.get<CarouselSlideResponseDto[]>(
      HomepageCacheService.KEY_CAROUSEL,
    );
    if (cached) return cached;

    const slides = await this.findActiveSlides();
    const hydrated = await this.hydrateSlides(slides);

    await this.cache.set(HomepageCacheService.KEY_CAROUSEL, hydrated);
    return hydrated;
  }

  /**
   * Réponse agrégée pour la home (1 seul appel HTTP côté frontend).
   * Toutes les sections sont chargées en parallèle puis cachées ensemble.
   */
  async getHomepage(): Promise<HomepageResponseDto> {
    const cached = await this.cache.get<HomepageResponseDto>(
      HomepageCacheService.KEY_HOMEPAGE,
    );
    if (cached) return cached;

    const [carousel, popularCategories, featuredAnnouncements, promotions] =
      await Promise.all([
        this.getPublicCarousel(),
        this.loadPopularCategories(),
        this.loadFeaturedAnnouncements(),
        this.loadActivePromotions(),
      ]);

    const payload: HomepageResponseDto = {
      carousel,
      popularCategories,
      featuredAnnouncements,
      promotions,
    };

    await this.cache.set(HomepageCacheService.KEY_HOMEPAGE, payload);
    return payload;
  }

  // ---------------------------------------------------------------------------
  // ADMIN ENDPOINTS
  // ---------------------------------------------------------------------------

  async createSlide(dto: CreateCarouselSlideDto): Promise<CarouselSlideResponseDto> {
    this.validateBusinessRules(dto);

    const created = await this.prisma.carouselSlide.create({
      data: {
        title: dto.title,
        subtitle: dto.subtitle,
        description: dto.description,
        imageUrl: dto.imageUrl,
        mobileImageUrl: dto.mobileImageUrl,
        backgroundImageUrl: dto.backgroundImageUrl,
        displayOrder: dto.displayOrder ?? 0,
        isActive: dto.isActive ?? true,
        targetType: dto.targetType,
        announcementIds: dto.announcementIds ?? [],
        promotionId: dto.promotionId,
        categoryId: dto.categoryId,
        externalUrl: dto.externalUrl,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
      },
    });

    await this.cache.invalidateAll();
    return this.toResponse(created);
  }

  async listSlides(): Promise<CarouselSlideResponseDto[]> {
    const slides = await this.prisma.carouselSlide.findMany({
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return slides.map((s) => this.toResponse(s));
  }

  async getSlideById(id: string): Promise<CarouselSlideResponseDto> {
    const slide = await this.prisma.carouselSlide.findUnique({ where: { id } });
    if (!slide) throw new NotFoundException(`Slide ${id} introuvable`);
    return this.toResponse(slide);
  }

  async updateSlide(
    id: string,
    dto: UpdateCarouselSlideDto,
  ): Promise<CarouselSlideResponseDto> {
    const existing = await this.prisma.carouselSlide.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Slide ${id} introuvable`);

    // Re-valide les invariants métier sur l'état FUSIONNÉ (pas seulement sur les champs envoyés)
    // pour éviter qu'un PATCH partiel laisse la slide dans un état incohérent.
    const merged: CreateCarouselSlideDto = {
      title: dto.title ?? existing.title ?? undefined,
      subtitle: dto.subtitle ?? existing.subtitle ?? undefined,
      description: dto.description ?? existing.description ?? undefined,
      imageUrl: dto.imageUrl ?? existing.imageUrl,
      mobileImageUrl: dto.mobileImageUrl ?? existing.mobileImageUrl ?? undefined,
      backgroundImageUrl:
        dto.backgroundImageUrl ?? existing.backgroundImageUrl ?? undefined,
      displayOrder: dto.displayOrder ?? existing.displayOrder,
      isActive: dto.isActive ?? existing.isActive,
      targetType: dto.targetType ?? existing.targetType,
      announcementIds: dto.announcementIds ?? existing.announcementIds,
      promotionId: dto.promotionId ?? existing.promotionId ?? undefined,
      categoryId: dto.categoryId ?? existing.categoryId ?? undefined,
      externalUrl: dto.externalUrl ?? existing.externalUrl ?? undefined,
      startsAt:
        dto.startsAt ?? existing.startsAt?.toISOString() ?? undefined,
      endsAt: dto.endsAt ?? existing.endsAt?.toISOString() ?? undefined,
    };
    this.validateBusinessRules(merged);

    const updated = await this.prisma.carouselSlide.update({
      where: { id },
      data: {
        title: dto.title,
        subtitle: dto.subtitle,
        description: dto.description,
        imageUrl: dto.imageUrl,
        mobileImageUrl: dto.mobileImageUrl,
        backgroundImageUrl: dto.backgroundImageUrl,
        displayOrder: dto.displayOrder,
        isActive: dto.isActive,
        targetType: dto.targetType,
        announcementIds: dto.announcementIds,
        promotionId: dto.promotionId,
        categoryId: dto.categoryId,
        externalUrl: dto.externalUrl,
        startsAt: dto.startsAt !== undefined ? new Date(dto.startsAt) : undefined,
        endsAt: dto.endsAt !== undefined ? new Date(dto.endsAt) : undefined,
      },
    });

    await this.cache.invalidateAll();
    return this.toResponse(updated);
  }

  async deleteSlide(id: string): Promise<void> {
    const existing = await this.prisma.carouselSlide.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Slide ${id} introuvable`);

    await this.prisma.carouselSlide.delete({ where: { id } });
    await this.cache.invalidateAll();
  }

  async setActive(id: string, isActive: boolean): Promise<CarouselSlideResponseDto> {
    const existing = await this.prisma.carouselSlide.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Slide ${id} introuvable`);

    const updated = await this.prisma.carouselSlide.update({
      where: { id },
      data: { isActive },
    });

    await this.cache.invalidateAll();
    return this.toResponse(updated);
  }

  async reorderSlides(
    dto: ReorderCarouselSlidesDto,
  ): Promise<CarouselSlideResponseDto[]> {
    // MongoDB / Prisma ne supporte pas $transaction interactive : on enchaîne en parallèle.
    // En cas d'échec partiel, on invalide quand même le cache pour ne pas servir un ordre
    // incohérent depuis Redis.
    try {
      await Promise.all(
        dto.items.map((item) =>
          this.prisma.carouselSlide.update({
            where: { id: item.id },
            data: { displayOrder: item.displayOrder },
          }),
        ),
      );
    } finally {
      await this.cache.invalidateAll();
    }

    return this.listSlides();
  }

  // ---------------------------------------------------------------------------
  // PRIVATE
  // ---------------------------------------------------------------------------

  /**
   * Validation métier croisée. Volontairement extraite du DTO pour pouvoir être
   * réappliquée à l'état fusionné lors d'un PATCH.
   */
  private validateBusinessRules(dto: CreateCarouselSlideDto): void {
    if (!dto.imageUrl) {
      throw new BadRequestException('imageUrl est obligatoire');
    }

    if ((dto.displayOrder ?? 0) < 0) {
      throw new BadRequestException('displayOrder doit être positif');
    }

    if (dto.startsAt && dto.endsAt && new Date(dto.startsAt) >= new Date(dto.endsAt)) {
      throw new BadRequestException('startsAt doit être strictement inférieur à endsAt');
    }

    const ids = dto.announcementIds ?? [];

    switch (dto.targetType) {
      case CarouselTargetType.NONE:
        // Aucun rattachement : rien à valider de plus.
        break;

      case CarouselTargetType.ANNOUNCEMENT:
        if (ids.length !== 1) {
          throw new BadRequestException(
            'Pour targetType=ANNOUNCEMENT, announcementIds doit contenir exactement 1 élément',
          );
        }
        break;

      case CarouselTargetType.ANNOUNCEMENTS:
        if (ids.length < 2) {
          throw new BadRequestException(
            'Pour targetType=ANNOUNCEMENTS, announcementIds doit contenir au moins 2 éléments',
          );
        }
        break;

      case CarouselTargetType.PROMOTION:
        if (!dto.promotionId) {
          throw new BadRequestException(
            'Pour targetType=PROMOTION, promotionId est obligatoire',
          );
        }
        break;

      case CarouselTargetType.CATEGORY:
        if (!dto.categoryId) {
          throw new BadRequestException(
            'Pour targetType=CATEGORY, categoryId est obligatoire',
          );
        }
        break;

      case CarouselTargetType.EXTERNAL_URL:
        if (!dto.externalUrl) {
          throw new BadRequestException(
            'Pour targetType=EXTERNAL_URL, externalUrl est obligatoire',
          );
        }
        break;
    }
  }

  private async findActiveSlides(): Promise<CarouselSlide[]> {
    const now = new Date();
    return this.prisma.carouselSlide.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * Hydrate les annonces référencées en UN SEUL appel pour TOUTES les slides
   * (évite N+1). Filtre sur stockQuantity > 0 (≈ "publiée / disponible").
   */
  private async hydrateSlides(
    slides: CarouselSlide[],
  ): Promise<CarouselSlideResponseDto[]> {
    const allIds = Array.from(
      new Set(
        slides
          .filter(
            (s) =>
              s.targetType === CarouselTargetType.ANNOUNCEMENT ||
              s.targetType === CarouselTargetType.ANNOUNCEMENTS,
          )
          .flatMap((s) => s.announcementIds),
      ),
    );

    let byId: Map<string, LightAnnouncement> = new Map();
    if (allIds.length > 0) {
      try {
        const rows = await this.prisma.announcement.findMany({
          where: {
            id: { in: allIds },
            stockQuantity: { gt: 0 },
          },
          select: ANNOUNCEMENT_LIGHT_SELECT,
        });
        byId = new Map(rows.map((r) => [r.id, r]));
      } catch (err) {
        // En cas de souci DB sur l'hydratation, on dégrade plutôt que de tout casser :
        // les slides restent affichables avec une liste announcements vide.
        this.logger.error(
          `Hydratation des annonces du carousel échouée: ${(err as Error).message}`,
        );
      }
    }

    return slides.map((slide) => {
      const announcements =
        slide.targetType === CarouselTargetType.ANNOUNCEMENT ||
        slide.targetType === CarouselTargetType.ANNOUNCEMENTS
          ? slide.announcementIds
              .map((id) => byId.get(id))
              .filter((a): a is LightAnnouncement => Boolean(a))
              .map((a) => this.toAnnouncementSummary(a))
          : [];

      return { ...this.toResponse(slide), announcements };
    });
  }

  private toResponse(slide: CarouselSlide): CarouselSlideResponseDto {
    return {
      id: slide.id,
      title: slide.title,
      subtitle: slide.subtitle,
      description: slide.description,
      imageUrl: slide.imageUrl,
      mobileImageUrl: slide.mobileImageUrl,
      backgroundImageUrl: slide.backgroundImageUrl,
      displayOrder: slide.displayOrder,
      isActive: slide.isActive,
      targetType: slide.targetType,
      announcementIds: slide.announcementIds,
      promotionId: slide.promotionId,
      categoryId: slide.categoryId,
      externalUrl: slide.externalUrl,
      startsAt: slide.startsAt?.toISOString() ?? null,
      endsAt: slide.endsAt?.toISOString() ?? null,
      createdAt: slide.createdAt.toISOString(),
      updatedAt: slide.updatedAt.toISOString(),
    };
  }

  private toAnnouncementSummary(
    a: LightAnnouncement,
  ): CarouselAnnouncementSummaryDto {
    const location = [a.city, a.district].filter(Boolean).join(', ') || null;
    return {
      id: a.id,
      title: a.title,
      slug: this.buildSlug(a.title, a.id),
      price: a.price,
      currency: a.currency ?? 'XAF',
      location,
      mainImageUrl: a.images?.[0] ?? null,
      status: a.stockQuantity > 0 ? 'PUBLISHED' : 'OUT_OF_STOCK',
    };
  }

  /**
   * Slug stable, indépendant d'un éventuel champ DB. Le service announcements
   * n'a pas (encore) de slug, donc on le construit ici ; côté frontend le routing
   * utilise déjà `/products?id=` en complément.
   */
  private buildSlug(title: string, id: string): string {
    const base = (title || 'item')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    return `${base || 'item'}-${id}`;
  }

  // -- Sections additionnelles de la home (légères) --------------------------

  private async loadPopularCategories(): Promise<HomepageCategoryDto[]> {
    const grouped = await this.prisma.announcement.groupBy({
      by: ['categoryId'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 8,
    });

    if (grouped.length === 0) return [];

    const categories = await this.prisma.category.findMany({
      where: { id: { in: grouped.map((g) => g.categoryId) } },
      select: { id: true, name: true, image: true },
    });
    const catById = new Map(categories.map((c) => [c.id, c]));

    const result: HomepageCategoryDto[] = [];
    for (const g of grouped) {
      const c = catById.get(g.categoryId);
      if (!c) continue;
      result.push({ id: c.id, name: c.name, image: c.image ?? null, count: g._count.id });
    }
    return result;
  }

  private async loadFeaturedAnnouncements(): Promise<
    HomepageFeaturedAnnouncementDto[]
  > {
    const rows = await this.prisma.announcement.findMany({
      where: { stockQuantity: { gt: 0 } },
      orderBy: [{ rate: 'desc' }, { viewCount: 'desc' }, { createdAt: 'desc' }],
      take: 12,
      select: ANNOUNCEMENT_LIGHT_SELECT,
    });

    return rows.map((a) => ({
      id: a.id,
      title: a.title,
      slug: this.buildSlug(a.title, a.id),
      price: a.price,
      currency: a.currency ?? 'XAF',
      location: [a.city, a.district].filter(Boolean).join(', ') || null,
      mainImageUrl: a.images?.[0] ?? null,
    }));
  }

  private async loadActivePromotions(): Promise<HomepagePromotionDto[]> {
    const now = new Date();
    const promos = await this.prisma.promotion.findMany({
      where: {
        status: PromotionStatus.ACTIVE,
        startDate: { lte: now },
        endDate: { gte: now },
      },
      orderBy: { startDate: 'desc' },
      take: 12,
      select: {
        id: true,
        type: true,
        startDate: true,
        endDate: true,
        announcementId: true,
      },
    });

    return promos.map((p) => ({
      id: p.id,
      type: p.type,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
      announcementId: p.announcementId,
    }));
  }
}
