import { ApiProperty } from '@nestjs/swagger';
import { CarouselSlideResponseDto } from './carousel-slide-response.dto';

/** Catégorie populaire (forme légère pour la home). */
export class HomepageCategoryDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ required: false }) image?: string | null;
  @ApiProperty() count!: number;
}

/** Annonce vedette : sous-ensemble léger d'Announcement. */
export class HomepageFeaturedAnnouncementDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() price!: number;
  @ApiProperty({ default: 'XAF' }) currency!: string;
  @ApiProperty({ required: false }) location?: string | null;
  @ApiProperty({ required: false }) mainImageUrl?: string | null;
}

/** Promotion compacte (pour résumé). */
export class HomepagePromotionDto {
  @ApiProperty() id!: string;
  @ApiProperty() type!: string;
  @ApiProperty() startDate!: string;
  @ApiProperty() endDate!: string;
  @ApiProperty() announcementId!: string;
}

export class HomepageResponseDto {
  @ApiProperty({ type: [CarouselSlideResponseDto] })
  carousel!: CarouselSlideResponseDto[];

  @ApiProperty({ type: [HomepageCategoryDto] })
  popularCategories!: HomepageCategoryDto[];

  @ApiProperty({ type: [HomepageFeaturedAnnouncementDto] })
  featuredAnnouncements!: HomepageFeaturedAnnouncementDto[];

  @ApiProperty({ type: [HomepagePromotionDto] })
  promotions!: HomepagePromotionDto[];
}
