import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CarouselTargetType } from '@generated/prisma';

/** Annonce hydratée embarquée dans une slide ANNOUNCEMENT(S). Payload léger. */
export class CarouselAnnouncementSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  slug!: string;

  @ApiProperty()
  price!: number;

  @ApiProperty({ default: 'XAF' })
  currency!: string;

  @ApiPropertyOptional()
  location?: string | null;

  @ApiPropertyOptional()
  mainImageUrl?: string | null;

  /** Le service announcements n'a pas de champ status explicite : valeur dérivée. */
  @ApiProperty()
  status!: string;
}

export class CarouselSlideResponseDto {
  @ApiProperty()
  id!: string;

  @ApiPropertyOptional()
  title?: string | null;

  @ApiPropertyOptional()
  subtitle?: string | null;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty()
  imageUrl!: string;

  @ApiPropertyOptional()
  mobileImageUrl?: string | null;

  @ApiPropertyOptional()
  backgroundImageUrl?: string | null;

  @ApiProperty()
  displayOrder!: number;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty({ enum: CarouselTargetType })
  targetType!: CarouselTargetType;

  @ApiProperty({ type: [String] })
  announcementIds!: string[];

  @ApiPropertyOptional()
  promotionId?: string | null;

  @ApiPropertyOptional()
  categoryId?: string | null;

  @ApiPropertyOptional()
  externalUrl?: string | null;

  @ApiPropertyOptional({ format: 'date-time' })
  startsAt?: string | null;

  @ApiPropertyOptional({ format: 'date-time' })
  endsAt?: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;

  /**
   * Annonces hydratées (uniquement quand le slide cible des annonces).
   * Peut être un tableau vide si les annonces référencées ne sont plus disponibles
   * — dans ce cas le frontend doit pouvoir afficher la slide sans casser.
   */
  @ApiPropertyOptional({ type: [CarouselAnnouncementSummaryDto] })
  announcements?: CarouselAnnouncementSummaryDto[];
}
