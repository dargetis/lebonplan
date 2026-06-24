import { ApiProperty } from '@nestjs/swagger';

export class HomepageSectionPriceDisplayDto {
  @ApiProperty() displayPrice!: number;
  @ApiProperty() originalDisplayPrice!: number;
  @ApiProperty() displayDiscountAmount!: number;
  @ApiProperty() discountPercentage!: number;
}

/** Produit minimal pour la homepage — sans données utilisateur (favoris, panier). */
export class HomepageSectionProductDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: [String] }) images!: string[];
  @ApiProperty() price!: number;
  @ApiProperty() discount!: number;
  @ApiProperty() currency!: string;
  @ApiProperty({ required: false, nullable: true }) condition!: string | null;
  @ApiProperty({ required: false, nullable: true }) conditionRate!: number | null;
  @ApiProperty() stockQuantity!: number;
  @ApiProperty() rate!: number;
  @ApiProperty() rateCount!: number;
  // Location
  @ApiProperty({ required: false, nullable: true }) city!: string | null;
  @ApiProperty({ required: false, nullable: true }) district!: string | null;
  // Delivery
  @ApiProperty({ required: false }) freeDelivery!: boolean;
  // Timestamps
  @ApiProperty({ required: false, nullable: true }) createdAt!: string | null;
  @ApiProperty({
    required: false,
    nullable: true,
    type: HomepageSectionPriceDisplayDto,
  })
  priceDisplay!: HomepageSectionPriceDisplayDto | null;
  @ApiProperty({ required: false, nullable: true })
  seller!: { username: string } | null;
}

/** Produit léger pour la grille de catégorie. */
export class HomepageCategoryProductDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ required: false, nullable: true }) mainImageUrl!: string | null;
}

/** Groupe de produits par catégorie (Section « Catégories populaires »). */
export class HomepageCategoryGroupDto {
  @ApiProperty() categoryId!: string;
  @ApiProperty() categoryName!: string;
  @ApiProperty({ type: [HomepageCategoryProductDto] })
  products!: HomepageCategoryProductDto[];
}

/** Réponse de GET /homepage/sections — toutes les sections sauf le carousel. */
export class HomepageSectionsResponseDto {
  @ApiProperty({ type: [HomepageCategoryGroupDto] })
  popularCategories!: HomepageCategoryGroupDto[];

  @ApiProperty({ type: [HomepageSectionProductDto] })
  recommendedProducts!: HomepageSectionProductDto[];

  @ApiProperty({ type: [HomepageSectionProductDto] })
  browseProducts!: HomepageSectionProductDto[];
}
