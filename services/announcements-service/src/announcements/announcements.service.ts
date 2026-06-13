// src/announcements/announcements.service.ts

import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaClient, PromotionStatus, Prisma } from '@generated/prisma';
import { CreateAnnouncementDto } from './dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from './dtos/update-announcement.dto';
import { SearchAnnouncementDto } from './dtos/search-announcement.dto';
import { PreviewAnnouncementPricingDto } from './dtos/preview-announcement-pricing.dto';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { STORAGE, type StorageRegistry } from '@lebonplan/shared-storage';
import { Types } from 'mongoose';
import { ElasticsearchService } from '../common/elasticsearch/elasticsearch.service';
import { PromotionsService } from './promotions/promotions.service';
import { PriceDisplayService } from './price-display.service';
import { ExtendedAuthPayload } from './common/interfaces/extended-auth-payload.interface';
import { apiResponse } from '../common/responses/api-response.util';
import { ApiResponse } from '../common/responses/api-response.interface';
import type { AnnouncementPriceDisplayMode } from '@lebonplan/shared-pricing';
import { DecrementAnnouncementStockItemDto } from './dtos/decrement-announcement-stock.dto';

type AnnouncementWhereClause = Prisma.AnnouncementWhereInput;

@Injectable()
export class AnnouncementsService {
  private readonly mediaDiskName = process.env.ANNOUNCEMENTS_MEDIA_DISK_NAME || 'media';

  constructor(
    private prisma: PrismaClient,
    private kafkaProducer: KafkaProducerService,
    private elasticsearchService: ElasticsearchService,
    private promotionsService: PromotionsService,
    private priceDisplayService: PriceDisplayService,
    @Inject(STORAGE)
    private readonly storage: StorageRegistry,
  ) { }

  private async uploadImage(file: Express.Multer.File): Promise<string> {
    const ext = file.originalname.includes('.') ? '.' + file.originalname.split('.').pop()!.toLowerCase() : '';
    const fileName = `${new Types.ObjectId().toHexString()}${ext}`;

    try {
      const disk = this.storage.disk(this.mediaDiskName);
      await disk.write(fileName, file.buffer, { contentType: file.mimetype });
      return disk.publicUrl(fileName);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadGatewayException(
        `Impossible d'uploader l'image (stockage indisponible). Vérifiez MINIO_* (${message})`,
      );
    }
  }

  private ensureValidAnnouncementId(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(`Invalid announcement id: ${id}`);
    }
  }

  private normalizeOptionalDimension(value?: number | null): number | null {
    if (value === undefined || value === null || value <= 0) {
      return null;
    }
    return Math.round(value);
  }

  private normalizeCreateDimensions<
    T extends { weightGrams?: number | null; lengthCm?: number | null; thicknessCm?: number | null },
  >(dto: T): T {
    return {
      ...dto,
      weightGrams: this.normalizeOptionalDimension(dto.weightGrams),
      lengthCm: this.normalizeOptionalDimension(dto.lengthCm),
      thicknessCm: this.normalizeOptionalDimension(dto.thicknessCm),
    };
  }

  private normalizeUpdateDimensions<
    T extends { weightGrams?: number | null; lengthCm?: number | null; thicknessCm?: number | null },
  >(dto: T): T {
    const result = { ...dto };

    if (Object.prototype.hasOwnProperty.call(dto, 'weightGrams')) {
      result.weightGrams = this.normalizeOptionalDimension(dto.weightGrams);
    }
    if (Object.prototype.hasOwnProperty.call(dto, 'lengthCm')) {
      result.lengthCm = this.normalizeOptionalDimension(dto.lengthCm);
    }
    if (Object.prototype.hasOwnProperty.call(dto, 'thicknessCm')) {
      result.thicknessCm = this.normalizeOptionalDimension(dto.thicknessCm);
    }

    return result;
  }

  private resolveFulfillmentOptions(params: {
    acceptHandDelivery?: boolean;
    acceptLogisticsDelivery?: boolean;
    depositAddressId?: string | null;
    preferredRelayPointIds?: string[] | null;
    existing?: {
      acceptHandDelivery?: boolean | null;
      acceptLogisticsDelivery?: boolean | null;
      depositAddressId?: string | null;
      preferredRelayPointIds?: string[] | null;
    };
  }) {
    const normalizeString = (value?: string | null): string | null => {
      if (value === undefined || value === null) return null;
      const trimmed = value.trim();
      return trimmed.length > 0 ? trimmed : null;
    };

    const nextHandDelivery =
      params.acceptHandDelivery ??
      params.existing?.acceptHandDelivery ??
      false;

    const nextLogisticsDelivery =
      params.acceptLogisticsDelivery !== undefined
        ? params.acceptLogisticsDelivery
        : params.depositAddressId !== undefined
          ? Boolean(normalizeString(params.depositAddressId))
          : params.existing?.acceptLogisticsDelivery ??
            Boolean(normalizeString(params.existing?.depositAddressId));

    const explicitDepositAddressId = normalizeString(params.depositAddressId);
    const existingDepositAddressId = normalizeString(params.existing?.depositAddressId);
    const nextDepositAddressId =
      params.depositAddressId !== undefined
        ? explicitDepositAddressId
        : existingDepositAddressId;

    const explicitRelayPointIds =
      params.preferredRelayPointIds !== undefined
        ? params.preferredRelayPointIds ?? []
        : undefined;
    const nextPreferredRelayPointIds =
      explicitRelayPointIds ?? params.existing?.preferredRelayPointIds ?? [];

    if (!nextHandDelivery && !nextLogisticsDelivery) {
      throw new BadRequestException(
        'Au moins un mode de remise doit être activé.',
      );
    }

    if (nextLogisticsDelivery && !nextDepositAddressId) {
      throw new BadRequestException(
        "L'adresse de dépôt est requise lorsque la livraison logistique est activée.",
      );
    }

    if (!nextLogisticsDelivery) {
      if (explicitDepositAddressId) {
        throw new BadRequestException(
          "L'adresse de dépôt n'est autorisée que lorsque la livraison logistique est activée.",
        );
      }

      if (explicitRelayPointIds && explicitRelayPointIds.length > 0) {
        throw new BadRequestException(
          'Les points relais préférés ne sont autorisés que lorsque la livraison logistique est activée.',
        );
      }
    }

    return {
      acceptHandDelivery: nextHandDelivery,
      acceptLogisticsDelivery: nextLogisticsDelivery,
      depositAddressId: nextLogisticsDelivery
        ? nextDepositAddressId
        : params.depositAddressId === undefined
          ? existingDepositAddressId
          : null,
      preferredRelayPointIds: nextLogisticsDelivery
        ? nextPreferredRelayPointIds
        : params.preferredRelayPointIds === undefined
          ? params.existing?.preferredRelayPointIds ?? []
          : [],
    };
  }

  /**
   * Étend une liste d'IDs de catégories avec tous les descendants (enfants, petits-enfants, etc.).
   * Permet de retourner les annonces des sous-catégories quand on filtre par une catégorie parente.
   */
  private async expandCategoryIdsWithDescendants(ids: string[]): Promise<string[]> {
    if (!ids.length) return [];
    const result = new Set<string>(ids);
    let current = [...ids];
    while (current.length > 0) {
      const children = await this.prisma.category.findMany({
        where: { parentId: { in: current } },
        select: { id: true },
      });
      const newIds = children.map((c) => c.id).filter((id) => !result.has(id));
      newIds.forEach((id) => result.add(id));
      current = newIds;
    }
    return Array.from(result);
  }

  private async getActivePromotionTypes(id: string) {
    const promotions = await this.prisma.promotion.findMany({
      where: {
        announcementId: id,
        status: PromotionStatus.ACTIVE,
      },
      select: { type: true },
    });
    return promotions.map((p) => p.type);
  }

  private async hasActivePromotion(id: string) {
    const types = await this.getActivePromotionTypes(id);
    return types.length > 0;
  }

  private async getFavoriteSet(userId: number | undefined, announcementIds: string[]) {
    if (!userId || announcementIds.length === 0) {
      return new Set<string>();
    }

    const favDocs = await this.prisma.favorite.findMany({
      where: {
        userId,
        announcementId: { in: announcementIds },
      },
      select: { announcementId: true },
    });

    return new Set(favDocs.map((favorite) => favorite.announcementId));
  }

  async create(
    dto: CreateAnnouncementDto,
    user: ExtendedAuthPayload,
    files?: Express.Multer.File[],
  ) {
    if (!Types.ObjectId.isValid(dto.categoryId)) {
      throw new BadRequestException('Invalid categoryId format.');
    }

    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException(
        `Category with ID ${dto.categoryId} does not exist.`,
      );
    }

    const fulfillmentOptions = this.resolveFulfillmentOptions({
      acceptHandDelivery: dto.acceptHandDelivery,
      acceptLogisticsDelivery: dto.acceptLogisticsDelivery,
      depositAddressId: dto.depositAddressId,
      preferredRelayPointIds: dto.preferredRelayPointIds,
    });

    const images: string[] = [];

    if (files && files.length > 0) {
      for (const file of files) {
        const imageUrl = await this.uploadImage(file);
        images.push(imageUrl);
      }
    }

    // Vendeur : si l’admin envoie l’objet seller, on l’utilise ; sinon l’utilisateur connecté
    type SellerShape = { id: number; username: string; email: string; rate: number; rateCount: number; profilePicture: string | null };
    let seller: SellerShape;
    const hasSellerFields = dto.sellerId != null || (dto.sellerUsername != null && dto.sellerUsername !== '') || (dto.sellerEmail != null && dto.sellerEmail !== '');
    if (!hasSellerFields) {
      seller = {
        id: user.id,
        username: user.username ?? '',
        email: user.email ?? '',
        rate: (user as { rate?: number }).rate ?? 0,
        rateCount: (user as { rateCount?: number }).rateCount ?? 0,
        profilePicture: (user as { profilePicture?: string | null }).profilePicture ?? null,
      };
    } else {
      const id = dto.sellerId != null ? Number(dto.sellerId) : undefined;
      const username = dto.sellerUsername != null && dto.sellerUsername !== '' ? String(dto.sellerUsername) : undefined;
      const email = dto.sellerEmail != null && dto.sellerEmail !== '' ? String(dto.sellerEmail) : undefined;
      if (id === undefined || username === undefined || email === undefined) {
        throw new BadRequestException(
          'Vendeur invalide : lorsque vous envoyez un vendeur, sellerId, sellerUsername et sellerEmail sont requis.',
        );
      }
      seller = {
        id,
        username,
        email,
        rate: dto.sellerRate ?? 0,
        rateCount: dto.sellerRateCount ?? 0,
        profilePicture: dto.sellerProfilePicture ?? null,
      };
    }

    // Exclure seller et images du spread (on utilise les variables construites ci-dessus)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- destructuring pour omit
    const { sellerId: _si, sellerUsername: _su, sellerEmail: _se, sellerRate: _sr, sellerRateCount: _src, sellerProfilePicture: _sp, images: _omitImages, ...restDto } = dto;
    const normalizedDto = this.normalizeCreateDimensions(restDto);
    const pricingState = await this.priceDisplayService.calculatePricingState(
      dto.price,
      dto.discount || 0,
      dto.priceDisplayMode || 'without_commission',
      dto.categoryId,
    );
    const newAnnouncement = await this.prisma.announcement.create({
      data: {
        ...normalizedDto,
        price: pricingState.priceDisplay.finalPrice,
        priceDisplayMode: dto.priceDisplayMode || 'without_commission',
        pricingRefs: pricingState.pricingRefs as Prisma.InputJsonValue,
        freeDelivery: dto.freeDelivery ?? false,
        acceptHandDelivery: fulfillmentOptions.acceptHandDelivery,
        acceptLogisticsDelivery: fulfillmentOptions.acceptLogisticsDelivery,
        depositAddressId: fulfillmentOptions.depositAddressId,
        preferredRelayPointIds: fulfillmentOptions.preferredRelayPointIds,
        seller: { set: seller },
        images,
      },
    });

    await this.kafkaProducer.emit(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_PUBLISHED, {
      announceId: newAnnouncement.id,
      sellerId: newAnnouncement.seller.id,
      title: newAnnouncement.title,
      price: newAnnouncement.price,
      category: category.name,
      description: newAnnouncement.description,
      city: newAnnouncement.city,
      district: newAnnouncement.district,
      images: newAnnouncement.images,
      publishedAt: newAnnouncement.createdAt
    }, `announcement-${newAnnouncement.id}`);

    const announcementWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPriceForAnnouncement(
        newAnnouncement,
      );

    return apiResponse({
      data: announcementWithPriceDisplay,
      message: 'Annonce créée avec succès',
    });
  }

  // Add images on existing announcement
  async addImages(id: string, files: Express.Multer.File[]) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid announcement ID format.');
    }

    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });

    if (!announcement) {
      throw new NotFoundException(`Announcement with ID ${id} not found.`);
    }

    const newImages: string[] = [];

    for (const file of files) {
      const imageUrl = await this.uploadImage(file);
      newImages.push(imageUrl);
    }

    const updatedAnnouncement = await this.prisma.announcement.update({
      where: { id },
      data: { images: { push: newImages } },
      include: { category: true },
    });

    await this.kafkaProducer.emit(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_UPDATED, {
      announceId: updatedAnnouncement.id,
      sellerId: updatedAnnouncement.seller.id,
      title: updatedAnnouncement.title,
      price: updatedAnnouncement.price,
      description: updatedAnnouncement.description,
      images: updatedAnnouncement.images,
      updatedAt: updatedAnnouncement.updatedAt
    }, `announcement-${updatedAnnouncement.id}`);

    return apiResponse({
      data: updatedAnnouncement,
      message: 'Images ajoutées avec succès',
    });
  }

  async findOne(id: string, userId?: number) {
    this.ensureValidAnnouncementId(id);

    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!announcement) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }
    const activePromotionTypes = await this.getActivePromotionTypes(id);
    const hasActivePromotion = activePromotionTypes.length > 0;
    const announcementWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPriceForAnnouncement(
        announcement,
      );
    const favoriteSet = await this.getFavoriteSet(userId, [announcement.id]);

    return apiResponse({
      data: {
        ...announcementWithPriceDisplay,
        isFavorite: userId ? favoriteSet.has(announcement.id) : false,
        hasActivePromotion,
        activePromotionTypes,
      },
    });
  }

  async findManyByIds(ids: string[], userId?: number) {
    const announcements = await this.prisma.announcement.findMany({
      where: {
        id: { in: ids },
      },
      include: { category: true },
    });

    // Calculer les prix d'affichage pour toutes les annonces
    const announcementsWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPricesForAnnouncements(
        announcements,
      );
    const favoriteSet = await this.getFavoriteSet(
      userId,
      announcementsWithPriceDisplay.map((announcement) => announcement.id),
    );

    // Ajouter les promotions actives pour chaque annonce
    const announcementsWithPromotions = await Promise.all(
      announcementsWithPriceDisplay.map(async (announcement) => {
        const activePromotionTypes = await this.getActivePromotionTypes(announcement.id);
        return {
          ...announcement,
          isFavorite: userId ? favoriteSet.has(announcement.id) : false,
          hasActivePromotion: activePromotionTypes.length > 0,
          activePromotionTypes,
        };
      }),
    );

    return apiResponse({
      data: announcementsWithPromotions,
    });
  }

  async update(id: string, dto: UpdateAnnouncementDto) {
    this.ensureValidAnnouncementId(id);

    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }

    const fulfillmentOptions = this.resolveFulfillmentOptions({
      acceptHandDelivery: dto.acceptHandDelivery,
      acceptLogisticsDelivery: dto.acceptLogisticsDelivery,
      depositAddressId: dto.depositAddressId,
      preferredRelayPointIds: dto.preferredRelayPointIds,
      existing: {
        acceptHandDelivery: announcement.acceptHandDelivery,
        acceptLogisticsDelivery:
          (announcement as { acceptLogisticsDelivery?: boolean | null })
            .acceptLogisticsDelivery ?? Boolean(announcement.depositAddressId),
        depositAddressId: announcement.depositAddressId,
        preferredRelayPointIds: announcement.preferredRelayPointIds,
      },
    });

    const { sellerId, sellerUsername, sellerEmail, sellerRate, sellerRateCount, sellerProfilePicture, categoryId, preferredRelayPointIds: _preferredRelayPointIds, ...restDto } = dto;
    const normalizedDto = this.normalizeUpdateDimensions(restDto);
    const data: Prisma.AnnouncementUpdateInput = { ...normalizedDto } as Prisma.AnnouncementUpdateInput;

    if (categoryId !== undefined) {
      data.category = { connect: { id: categoryId } };
    }

    data.depositAddressId = fulfillmentOptions.depositAddressId;
    data.preferredRelayPointIds = { set: fulfillmentOptions.preferredRelayPointIds };
    data.acceptHandDelivery = fulfillmentOptions.acceptHandDelivery;
    data.acceptLogisticsDelivery = fulfillmentOptions.acceptLogisticsDelivery;

    const nextPrice = dto.price ?? announcement.price;
    const nextDiscount = dto.discount ?? announcement.discount;
    const nextPriceDisplayMode: AnnouncementPriceDisplayMode =
      dto.priceDisplayMode ??
      (announcement.priceDisplayMode === 'with_commission'
        ? 'with_commission'
        : 'without_commission');
    const nextCategoryId = dto.categoryId ?? announcement.categoryId;
    const shouldRecalculatePricing =
      dto.price !== undefined ||
      dto.discount !== undefined ||
      dto.priceDisplayMode !== undefined ||
      dto.categoryId !== undefined;

    if (shouldRecalculatePricing) {
      const pricingState = await this.priceDisplayService.calculatePricingState(
        nextPrice,
        nextDiscount,
        nextPriceDisplayMode,
        nextCategoryId,
        announcement.pricingRefs,
      );

      data.price = pricingState.priceDisplay.finalPrice;
      data.pricingRefs = pricingState.pricingRefs as Prisma.InputJsonValue;
    }

    if (dto.freeDelivery !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- DTO validé (Transform toBoolean)
      data.freeDelivery = dto.freeDelivery;
    }
    if (sellerId !== undefined || sellerUsername !== undefined || sellerEmail !== undefined || sellerRate !== undefined || sellerRateCount !== undefined || sellerProfilePicture !== undefined) {
      const current = announcement.seller;
      const sellerData = {
        id: sellerId ?? current.id,
        username: sellerUsername ?? current.username,
        email: sellerEmail ?? current.email,
        rate: sellerRate ?? current.rate ?? 0,
        rateCount: sellerRateCount ?? current.rateCount ?? 0,
        profilePicture: sellerProfilePicture === undefined ? (current.profilePicture ?? null) : sellerProfilePicture,
      };
      data.seller = { set: sellerData };
    }

    const updatedAnnouncement = await this.prisma.announcement.update({
      where: { id },
      data,
    });
    // Publish an event
    await this.kafkaProducer.emit(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_UPDATED, {
      announceId: updatedAnnouncement.id,
      sellerId: updatedAnnouncement.seller.id,
      title: updatedAnnouncement.title,
      price: updatedAnnouncement.price,
      description: updatedAnnouncement.description,
      images: updatedAnnouncement.images,
      updatedAt: updatedAnnouncement.updatedAt
    }, `announcement-${updatedAnnouncement.id}`);

    const announcementWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPriceForAnnouncement(
        updatedAnnouncement,
      );

    return apiResponse({
      data: announcementWithPriceDisplay,
      message: 'Annonce mise à jour avec succès',
    });
  }

  async remove(id: string) {
    this.ensureValidAnnouncementId(id);

    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }
    await this.prisma.announcement.delete({ where: { id } });
    // Publish an event
    await this.kafkaProducer.emit(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_DELETED, {
      announceId: id,
      deletedAt: new Date().toISOString()
    }, `announcement-${id}`);

    return apiResponse({
      message: 'Annonce supprimée avec succès',
      data: { id },
    });
  }

  async search(query: string, page: number, limit: number) {
    return this.elasticsearchService.searchAnnouncements(query, page, limit);
  }

  /**
   * Pagination + filtration
   */
  async list(searchDto: SearchAnnouncementDto, userId?: number) {
    const {
      keyword,
      city,
      district,
      minPrice,
      maxPrice,
      categoryId,
      categoryIds: categoryIdsParam,
      sellerId,
      favoriteOnly = false,
      condition: conditionFilter,
      orderBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
    } = searchDto;

    // Un seul tableau d'IDs : categoryIds (liste) ou [categoryId] (un seul)
    const categoryIds = categoryIdsParam
      ? categoryIdsParam.split(',').map((s) => s.trim()).filter(Boolean)
      : categoryId
        ? [categoryId]
        : undefined;

    const skip = (page - 1) * limit;
    const take = limit;

    const whereClause: AnnouncementWhereClause = {};

    if (keyword) {
      // Search inside title or description
      whereClause.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
        { fullDescription: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    if (city) {
      whereClause.city = { contains: city, mode: 'insensitive' };
    }

    if (district) {
      whereClause.district = { contains: district, mode: 'insensitive' };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      whereClause.price = {};
      if (minPrice !== undefined) {
        whereClause.price.gte = Number(minPrice);
      }
      if (maxPrice !== undefined) {
        whereClause.price.lte = Number(maxPrice);
      }
    }

    if (categoryIds?.length) {
      const expandedIds = await this.expandCategoryIdsWithDescendants(categoryIds);
      whereClause.categoryId = { in: expandedIds };
    }

    if (conditionFilter) {
      const conditions = conditionFilter.split(',').map((c) => c.trim()).filter(Boolean);
      if (conditions.length > 0) {
        const conditionOr: Prisma.AnnouncementWhereInput = {
          OR: conditions.map((c) => ({
            condition: {
              equals: c,
              mode: Prisma.QueryMode.insensitive,
            },
          })),
        };
        let existingAnd: Prisma.AnnouncementWhereInput[] = [];
        if (Array.isArray(whereClause.AND)) {
          existingAnd = whereClause.AND;
        } else if (whereClause.AND) {
          existingAnd = [whereClause.AND];
        }
        whereClause.AND = [...existingAnd, conditionOr];
      }
    }

    if (sellerId) {
      whereClause.seller = {
        is: { id: sellerId },
      };
    }

    if (favoriteOnly) {
      if (!userId) {
        return {
          results: [],
          page,
          limit,
          total: 0,
          totalPages: 0,
        };
      }

      const favoriteDocs = await this.prisma.favorite.findMany({
        where: { userId },
        select: { announcementId: true },
      });

      const favoriteAnnouncementIds = favoriteDocs.map((favorite) => favorite.announcementId);

      if (favoriteAnnouncementIds.length === 0) {
        return {
          results: [],
          page,
          limit,
          total: 0,
          totalPages: 0,
        };
      }

      whereClause.id = { in: favoriteAnnouncementIds };
    }

    const orderByField = orderBy === 'price' ? 'price' : 'createdAt';
    const orderByClause = { [orderByField]: sortOrder };

    const [results, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where: whereClause,
        skip,
        take,
        orderBy: orderByClause,
        include: { category: true },
      }),
      this.prisma.announcement.count({ where: whereClause }),
    ]);

    const favSet = await this.getFavoriteSet(
      userId,
      results.map((announcement: { id: string }) => announcement.id),
    );

    // Optimisation : calculer les prix en lot pour toutes les annonces
    const resultsWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPricesForAnnouncements(
        results,
      );

    const resultsWithFavorite = await Promise.all(
      resultsWithPriceDisplay.map(async (a) => {
        const types = await this.getActivePromotionTypes(a.id);
        return {
          ...a,
          isFavorite: userId ? favSet.has(a.id) : false,
          hasActivePromotion: types.length > 0,
          activePromotionTypes: types,
        };
      }),
    );

    return {
      results: resultsWithFavorite,
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    };
  }

  async updatePrice(announcementId: string, newPrice: number) {
    this.ensureValidAnnouncementId(announcementId);

    return this.prisma.announcement.update({
      where: { id: announcementId },
      data: { price: newPrice },
    });
  }

  async previewPricing(dto: PreviewAnnouncementPricingDto) {
    const pricingState = await this.priceDisplayService.calculatePricingState(
      dto.price,
      dto.discount || 0,
      dto.priceDisplayMode || 'without_commission',
      dto.categoryId,
      dto.pricingRefs,
    );

    return apiResponse({
      data: {
        ...pricingState.priceDisplay,
        pricingRefs: pricingState.pricingRefs,
      },
    });
  }

  async incrementViewCount(announcementId: string) {
    this.ensureValidAnnouncementId(announcementId);

    return this.prisma.announcement.update({
      where: { id: announcementId },
      data: { viewCount: { increment: 1 } },
    });
  }

  async incrementInteractionCount(announcementId: string) {
    this.ensureValidAnnouncementId(announcementId);

    return this.prisma.announcement.update({
      where: { id: announcementId },
      data: { interactionCount: { increment: 1 } },
    });
  }

  async decrementStockBatch(items: DecrementAnnouncementStockItemDto[]) {
    const aggregatedItems = new Map<string, number>();

    for (const item of items) {
      this.ensureValidAnnouncementId(item.announcementId);
      aggregatedItems.set(
        item.announcementId,
        (aggregatedItems.get(item.announcementId) ?? 0) + item.quantity,
      );
    }

    const decrementedIds = await this.prisma.$transaction(async (tx) => {
      const updatedIds: string[] = [];

      for (const [announcementId, quantity] of aggregatedItems.entries()) {
        const result = await tx.announcement.updateMany({
          where: {
            id: announcementId,
            stockQuantity: { gte: quantity },
          },
          data: {
            stockQuantity: { decrement: quantity },
          },
        });

        if (result.count === 0) {
          const existingAnnouncement = await tx.announcement.findUnique({
            where: { id: announcementId },
            select: { id: true, stockQuantity: true },
          });

          if (!existingAnnouncement) {
            throw new NotFoundException(`Announcement with id ${announcementId} not found`);
          }

          throw new BadRequestException(
            `Insufficient stock for announcement ${announcementId}. Available: ${existingAnnouncement.stockQuantity}, requested: ${quantity}`,
          );
        }

        updatedIds.push(announcementId);
      }

      return updatedIds;
    });

    const updatedAnnouncements = await this.prisma.announcement.findMany({
      where: {
        id: { in: decrementedIds },
      },
    });

    for (const announcement of updatedAnnouncements) {
      await this.kafkaProducer.emit(
        KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_UPDATED,
        {
          announceId: announcement.id,
          sellerId: announcement.seller.id,
          title: announcement.title,
          price: announcement.price,
          description: announcement.description,
          images: announcement.images,
          updatedAt: announcement.updatedAt,
          stockQuantity: announcement.stockQuantity,
        },
        `announcement-${announcement.id}`,
      );
    }

    return apiResponse({
      message: 'Stocks décrémentés avec succès',
      data: updatedAnnouncements.map((announcement) => ({
        id: announcement.id,
        stockQuantity: announcement.stockQuantity,
      })),
    });
  }

  async recommended(limit = 10, userId?: number) {
    const announcements = await this.prisma.announcement.findMany({
      orderBy: { interactionCount: 'desc' },
      take: limit,
      include: { category: true },
    });

    let favSet = new Set<string>();
    if (userId) {
      const favDocs = await this.prisma.favorite.findMany({
        where: {
          userId,
          announcementId: { in: announcements.map((a) => a.id) },
        },
        select: { announcementId: true },
      });
      favSet = new Set(favDocs.map((f) => f.announcementId));
    }

    // Optimisation : calculer les prix en lot pour toutes les annonces
    const announcementsWithPriceDisplay =
      await this.priceDisplayService.calculateDisplayPricesForAnnouncements(
        announcements,
      );

    return Promise.all(
      announcementsWithPriceDisplay.map(async (a) => {
        const types = await this.getActivePromotionTypes(a.id);
        return {
          ...a,
          isFavorite: userId ? favSet.has(a.id) : false,
          hasActivePromotion: types.length > 0,
          activePromotionTypes: types,
        };
      }),
    );
  }

  /**
   * Ajoute ou retire une annonce des favoris selon son état actuel
   * @param userId ID de l'utilisateur connecté
   * @param announcementId ID de l'annonce (ObjectId Mongo sous forme de string)
   * @returns { isFavorite: boolean }
   */
  async toggleFavorite(
    userId: number,
    announcementId: string,
  ): Promise<ApiResponse<{ isFavorite: boolean }>> {
    // Vérifie si l'annonce existe
    const announcement = await this.prisma.announcement.findUnique({
      where: { id: announcementId },
    });

    if (!announcement) {
      throw new NotFoundException('Annonce non trouvée');
    }

    // Cherche un favori existant
    const existing = await this.prisma.favorite.findFirst({
      where: { userId, announcementId },
    });

    if (existing) {
      // Supprime le favori existant
      await this.prisma.favorite.delete({
        where: { id: existing.id },
      });

      return apiResponse({
        data: { isFavorite: false },
        message: 'Annonce retirée des favoris',
      });
    } else {
      // Crée un favori
      await this.prisma.favorite.create({
        data: { userId, announcementId },
      });

      return apiResponse({
        data: { isFavorite: true },
        message: 'Annonce ajoutée aux favoris',
      });
    }
  }
}
