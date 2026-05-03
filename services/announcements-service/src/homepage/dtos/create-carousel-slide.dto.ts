import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Min,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CarouselTargetType } from '@generated/prisma';

/**
 * DTO de création d'une slide.
 * - Validation technique ici (formats, types, longueurs).
 * - Validation métier croisée (cohérence targetType ↔ payload, startsAt < endsAt)
 *   réalisée dans HomepageService pour pouvoir produire des messages contextualisés
 *   et factoriser entre Create/Update.
 */
export class CreateCarouselSlideDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  title?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @Length(1, 200)
  subtitle?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  description?: string;

  @ApiProperty({ description: 'Image principale (desktop). Obligatoire.' })
  @IsString()
  @IsUrl({ require_tld: false })
  imageUrl!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  mobileImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  backgroundImageUrl?: string;

  @ApiPropertyOptional({ minimum: 0, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ enum: CarouselTargetType, default: CarouselTargetType.NONE })
  @IsEnum(CarouselTargetType)
  targetType!: CarouselTargetType;

  @ApiPropertyOptional({
    type: [String],
    description:
      'Requis pour ANNOUNCEMENT (1 seul) et ANNOUNCEMENTS (>=2). Doit être unique.',
  })
  @ValidateIf(
    (o: CreateCarouselSlideDto) =>
      o.targetType === CarouselTargetType.ANNOUNCEMENT ||
      o.targetType === CarouselTargetType.ANNOUNCEMENTS,
  )
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsMongoId({ each: true })
  announcementIds?: string[];

  @ApiPropertyOptional()
  @ValidateIf((o: CreateCarouselSlideDto) => o.targetType === CarouselTargetType.PROMOTION)
  @IsMongoId()
  promotionId?: string;

  @ApiPropertyOptional()
  @ValidateIf((o: CreateCarouselSlideDto) => o.targetType === CarouselTargetType.CATEGORY)
  @IsMongoId()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'URL externe. Requis si targetType = EXTERNAL_URL.' })
  @ValidateIf((o: CreateCarouselSlideDto) => o.targetType === CarouselTargetType.EXTERNAL_URL)
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  externalUrl?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  startsAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  endsAt?: string;
}
