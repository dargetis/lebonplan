import {
  BadRequestException,
  BadGatewayException,
  Inject,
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
import { STORAGE, type StorageRegistry } from '@lebonplan/shared-storage';
import { Types } from 'mongoose';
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
import {
  HomepageCategoryGroupDto,
  HomepageCategoryProductDto,
  HomepageSectionProductDto,
  HomepageSectionsResponseDto,
} from './dtos/homepage-sections-response.dto';
import { HomepageCacheService } from './cache/homepage-cache.service';
import { PriceDisplayService } from '../announcements/price-display.service';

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

type SectionAnnouncementRow = {
  id: string;
  title: string;
  images: string[];
  price: number;
  discount: number | null;
  currency: string | null;
  condition: string | null;
  conditionRate: number | null;
  stockQuantity: number;
  rate: number;
  rateCount: number;
  // Location
  city?: string | null;
  district?: string | null;
  // Delivery
  freeDelivery?: boolean;
  // Timestamps
  createdAt?: Date | null;
  categoryId?: string | null;
  priceDisplayMode?: string | null;
  pricingRefs?: unknown;
  seller?: { username: string } | null;
  priceDisplay?: {
    displayPrice: number;
    finalPrice: number;
    sellerReceives: number;
    commission: number;
    commissionPercentage: number;
    inputPrice: number;
    inputDiscountAmount: number;
    originalPrice: number;
    discountedInputPrice: number;
    originalDisplayPrice: number;
    displayDiscountAmount: number;
    discountPercentage: number;
    discount: number;
    priceDisplayMode: string;
  };
};

type CarouselSlideFiles = {
  image?: Express.Multer.File[];
  mobileImage?: Express.Multer.File[];
  backgroundImage?: Express.Multer.File[];
};

@Injectable()
export class HomepageService {
  private readonly logger = new Logger(HomepageService.name);
  private readonly mediaDiskName = process.env.ANNOUNCEMENTS_MEDIA_DISK_NAME || 'media';

  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: HomepageCacheService,
    private readonly priceDisplayService: PriceDisplayService,
    @Inject(STORAGE)
    private readonly storage: StorageRegistry,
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
   * Réponse agrégée pour la home.
   *
   * Architecture actuelle :
   * - Le frontend Next.js appelle `/homepage/carousel` directement (endpoint dédié,
   *   cache Redis propre). Les autres sections (catégories, produits recommandés,
   *   produits à parcourir, dernières visites) sont chargées côté client via leurs
   *   propres endpoints.
   * - Cet endpoint `/homepage` reste disponible pour les clients tiers (mobile app,
   *   partenaires) qui ont besoin d'un seul appel agrégeant tout.
   *
   * Les sections popularCategories, featuredAnnouncements et promotions sont
   * calculées uniquement si un client externe les demande via cet endpoint.
   * Le cache Redis évite les recalculs répétés (TTL 120 s).
   */
  async getHomepage(): Promise<HomepageResponseDto> {
    const cached = await this.cache.get<HomepageResponseDto>(
      HomepageCacheService.KEY_HOMEPAGE,
    );
    if (cached) return cached;

    // Carousel depuis son propre cache Redis, autres sections en parallèle.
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

  async createSlide(
    dto: CreateCarouselSlideDto,
    files?: CarouselSlideFiles,
  ): Promise<CarouselSlideResponseDto> {
    const payload = await this.applyUploadedMedia(dto, files);
    this.validateBusinessRules(payload);

    const created = await this.prisma.carouselSlide.create({
      data: {
        title: payload.title,
        subtitle: payload.subtitle,
        description: payload.description,
        imageUrl: payload.imageUrl!,
        mobileImageUrl: payload.mobileImageUrl,
        backgroundImageUrl: payload.backgroundImageUrl,
        displayOrder: payload.displayOrder ?? 0,
        isActive: payload.isActive ?? true,
        targetType: payload.targetType,
        announcementIds: payload.announcementIds ?? [],
        promotionId: payload.promotionId,
        categoryId: payload.categoryId,
        externalUrl: payload.externalUrl,
        startsAt: payload.startsAt ? new Date(payload.startsAt) : null,
        endsAt: payload.endsAt ? new Date(payload.endsAt) : null,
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
    files?: CarouselSlideFiles,
  ): Promise<CarouselSlideResponseDto> {
    const existing = await this.prisma.carouselSlide.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Slide ${id} introuvable`);

    const payload = await this.applyUploadedMedia(dto, files);

    // Re-valide les invariants métier sur l'état FUSIONNÉ (pas seulement sur les champs envoyés)
    // pour éviter qu'un PATCH partiel laisse la slide dans un état incohérent.
    const merged: CreateCarouselSlideDto = {
      title: payload.title ?? existing.title ?? undefined,
      subtitle: payload.subtitle ?? existing.subtitle ?? undefined,
      description: payload.description ?? existing.description ?? undefined,
      imageUrl: payload.imageUrl ?? existing.imageUrl,
      mobileImageUrl: payload.mobileImageUrl ?? existing.mobileImageUrl ?? undefined,
      backgroundImageUrl:
        payload.backgroundImageUrl ?? existing.backgroundImageUrl ?? undefined,
      displayOrder: payload.displayOrder ?? existing.displayOrder,
      isActive: payload.isActive ?? existing.isActive,
      targetType: payload.targetType ?? existing.targetType,
      announcementIds: payload.announcementIds ?? existing.announcementIds,
      promotionId: payload.promotionId ?? existing.promotionId ?? undefined,
      categoryId: payload.categoryId ?? existing.categoryId ?? undefined,
      externalUrl: payload.externalUrl ?? existing.externalUrl ?? undefined,
      startsAt:
        payload.startsAt ?? existing.startsAt?.toISOString() ?? undefined,
      endsAt: payload.endsAt ?? existing.endsAt?.toISOString() ?? undefined,
    };
    this.validateBusinessRules(merged);

    const updated = await this.prisma.carouselSlide.update({
      where: { id },
      data: {
        title: payload.title,
        subtitle: payload.subtitle,
        description: payload.description,
        imageUrl: payload.imageUrl,
        mobileImageUrl: payload.mobileImageUrl,
        backgroundImageUrl: payload.backgroundImageUrl,
        displayOrder: payload.displayOrder,
        isActive: payload.isActive,
        targetType: payload.targetType,
        announcementIds: payload.announcementIds,
        promotionId: payload.promotionId,
        categoryId: payload.categoryId,
        externalUrl: payload.externalUrl,
        startsAt: payload.startsAt !== undefined ? new Date(payload.startsAt) : undefined,
        endsAt: payload.endsAt !== undefined ? new Date(payload.endsAt) : undefined,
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

  private async uploadImage(file: Express.Multer.File): Promise<string> {
    const fileName = `${new Types.ObjectId().toHexString()}-${file.originalname}`;

    try {
      const disk = this.storage.disk(this.mediaDiskName);
      await disk.write(fileName, file.buffer, { contentType: file.mimetype });
      return disk.publicUrl(fileName);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadGatewayException(
        `Impossible d'uploader l'image du carousel (stockage indisponible). Vérifiez MINIO_* (${message})`,
      );
    }
  }

  private async applyUploadedMedia<T extends CreateCarouselSlideDto | UpdateCarouselSlideDto>(
    dto: T,
    files?: CarouselSlideFiles,
  ): Promise<T> {
    const next = { ...dto };

    if (files?.image?.[0]) {
      next.imageUrl = await this.uploadImage(files.image[0]);
    }
    if (files?.mobileImage?.[0]) {
      next.mobileImageUrl = await this.uploadImage(files.mobileImage[0]);
    }
    if (files?.backgroundImage?.[0]) {
      next.backgroundImageUrl = await this.uploadImage(files.backgroundImage[0]);
    }

    return next;
  }

  /**
   * Validation métier croisée. Volontairement extraite du DTO pour pouvoir être
   * réappliquée à l'état fusionné lors d'un PATCH.
   */
  private validateBusinessRules(dto: CreateCarouselSlideDto): void {
    if (!dto.imageUrl) {
      throw new BadRequestException('Une image principale est obligatoire (fichier uploadé ou imageUrl existante)');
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

  // ---------------------------------------------------------------------------
  // ENDPOINT /homepage/sections — toutes les sections sauf le carousel
  // ---------------------------------------------------------------------------

  /**
   * Agrège en un seul appel toutes les données de la homepage **hors carousel**.
   *
   * Sections renvoyées :
   * - `popularCategories` : groupes catégorie × produits (pour SectionCategories)
   * - `recommendedProducts` : produits recommandés par interactions (pour SectionRecommendedProducts)
   * - `browseProducts` : dernières annonces actives (pour SectionBrowseProducts)
   *
   * Le carousel est volontairement exclu — il a son propre cache Redis et son endpoint
   * dédié (`GET /homepage/carousel`) qui lui permet d'être invalidé indépendamment.
   */
  async getHomepageSections(): Promise<HomepageSectionsResponseDto> {
    const cached = await this.cache.get<HomepageSectionsResponseDto>(
      HomepageCacheService.KEY_HOMEPAGE_SECTIONS,
    );
    if (cached) return cached;

    const [popularCategories, recommendedProducts, browseProducts] =
      await Promise.all([
        this.loadPopularCategoryGroups(),
        this.loadRecommendedSectionProducts(),
        this.loadBrowseSectionProducts(),
      ]);

    const payload: HomepageSectionsResponseDto = {
      popularCategories,
      recommendedProducts,
      browseProducts,
    };

    await this.cache.set(HomepageCacheService.KEY_HOMEPAGE_SECTIONS, payload);
    return payload;
  }

  /**
   * Sélectionne jusqu'à 60 annonces récentes, les groupe par catégorie,
   * et retourne les 4 catégories les plus représentées avec leurs produits.
   * Reproduit fidèlement la logique de regroupement du composant SectionCategories.
   */
  private async loadPopularCategoryGroups(): Promise<HomepageCategoryGroupDto[]> {
    const rows = await this.prisma.announcement.findMany({
      where: { stockQuantity: { gt: 0 } },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: {
        id: true,
        title: true,
        images: true,
        categoryId: true,
        category: { select: { id: true, name: true } },
      },
    });

    const grouped = new Map<
      string,
      { categoryName: string; products: HomepageCategoryProductDto[] }
    >();

    for (const row of rows) {
      const catId = row.categoryId;
      const catName = row.category?.name;
      if (!catId || !catName) continue;

      if (!grouped.has(catId)) {
        grouped.set(catId, { categoryName: catName, products: [] });
      }
      grouped.get(catId)!.products.push({
        id: row.id,
        title: row.title,
        mainImageUrl: row.images?.[0] ?? null,
      });
    }

    return Array.from(grouped.entries())
      .sort(([, a], [, b]) => b.products.length - a.products.length)
      .slice(0, 4)
      .map(([categoryId, { categoryName, products }]) => ({
        categoryId,
        categoryName,
        products: products.slice(0, 4),
      }));
  }

  /**
   * Produits recommandés : triés par `interactionCount` desc (même critère que l'endpoint
   * `/announcements/recommended`). Données publiques uniquement — `isFavorite` et `cartCount`
   * sont des données utilisateur non incluses ici.
   */
  private async loadRecommendedSectionProducts(): Promise<HomepageSectionProductDto[]> {
    const rows = await this.prisma.announcement.findMany({
      where: { stockQuantity: { gt: 0 } },
      orderBy: { interactionCount: 'desc' },
      take: 20,
      select: {
        id: true,
        title: true,
        images: true,
        price: true,
        discount: true,
        currency: true,
        condition: true,
        conditionRate: true,
        stockQuantity: true,
        rate: true,
        rateCount: true,
        city: true,
        district: true,
        freeDelivery: true,
        createdAt: true,
        categoryId: true,
        priceDisplayMode: true,
        pricingRefs: true,
      },
    });
    const rowsWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPricesForAnnouncements(
        rows,
      );

    return rowsWithPriceDisplay.map((a) => this.toSectionProduct(a));
  }

  /**
   * Produits à parcourir : dernières annonces actives, avec infos vendeur et note.
   * Utilisés par SectionBrowseProducts (ProductCard).
   */
  private async loadBrowseSectionProducts(): Promise<HomepageSectionProductDto[]> {
    const rows = await this.prisma.announcement.findMany({
      where: { stockQuantity: { gt: 0 } },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        title: true,
        images: true,
        price: true,
        discount: true,
        currency: true,
        condition: true,
        conditionRate: true,
        stockQuantity: true,
        rate: true,
        rateCount: true,
        city: true,
        district: true,
        freeDelivery: true,
        createdAt: true,
        categoryId: true,
        priceDisplayMode: true,
        pricingRefs: true,
        seller: { select: { username: true } },
      },
    });
    const rowsWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPricesForAnnouncements(
        rows,
      );

    return rowsWithPriceDisplay.map((a) =>
      this.toSectionProduct({
        ...a,
        seller: a.seller ? { username: a.seller.username } : null,
      }),
    );
  }

  private toSectionProduct(
    a: Partial<SectionAnnouncementRow>,
  ): HomepageSectionProductDto {
    const price = a.price ?? 0;
    const discount = a.discount ?? 0;
    return {
      id: a.id ?? '',
      title: a.title ?? '',
      images: a.images ?? [],
      price,
      discount,
      currency: a.currency ?? 'XAF',
      condition: a.condition ?? null,
      conditionRate: a.conditionRate ?? null,
      stockQuantity: a.stockQuantity ?? 0,
      rate: a.rate ?? 0,
      rateCount: a.rateCount ?? 0,
      city: a.city ?? null,
      district: a.district ?? null,
      freeDelivery: a.freeDelivery ?? false,
      createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : (a.createdAt ?? null),
      priceDisplay: a.priceDisplay
        ? {
            displayPrice: a.priceDisplay.displayPrice,
            originalDisplayPrice: a.priceDisplay.originalDisplayPrice,
            displayDiscountAmount: a.priceDisplay.displayDiscountAmount,
            discountPercentage: a.priceDisplay.discountPercentage,
          }
        : null,
      seller: a.seller ?? null,
    };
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
