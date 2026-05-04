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
import { Transform } from 'class-transformer';
import { CarouselTargetType } from '@generated/prisma';

function emptyStringToUndefined(value: unknown) {
  return value === '' || value === null || value === undefined ? undefined : value;
}

function parseOptionalInteger(value: unknown) {
  const normalized = emptyStringToUndefined(value);
  return normalized === undefined ? undefined : Number(normalized);
}

function parseOptionalBoolean(value: unknown) {
  const normalized = emptyStringToUndefined(value);
  if (normalized === undefined) {
    return undefined;
  }
  if (typeof normalized === 'boolean') {
    return normalized;
  }
  if (typeof normalized === 'string') {
    return normalized.toLowerCase() === 'true';
  }
  return Boolean(normalized);
}

function parseOptionalStringArray(value: unknown) {
  const normalized = emptyStringToUndefined(value);
  if (normalized === undefined) {
    return undefined;
  }
  return Array.isArray(normalized) ? normalized : [normalized];
}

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

  @ApiPropertyOptional({ description: 'Image principale existante (desktop). Requise si aucun fichier `image` n’est uploadé.' })
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsUrl({ require_tld: false })
  mobileImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsUrl({ require_tld: false })
  backgroundImageUrl?: string;

  @ApiPropertyOptional({ minimum: 0, default: 0 })
  @IsOptional()
  @Transform(({ value }) => parseOptionalInteger(value))
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @Transform(({ value }) => parseOptionalBoolean(value))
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
  @Transform(({ value }) => parseOptionalStringArray(value))
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsMongoId({ each: true })
  announcementIds?: string[];

  @ApiPropertyOptional()
  @ValidateIf((o: CreateCarouselSlideDto) => o.targetType === CarouselTargetType.PROMOTION)
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsMongoId()
  promotionId?: string;

  @ApiPropertyOptional()
  @ValidateIf((o: CreateCarouselSlideDto) => o.targetType === CarouselTargetType.CATEGORY)
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsMongoId()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'URL externe. Requis si targetType = EXTERNAL_URL.' })
  @ValidateIf((o: CreateCarouselSlideDto) => o.targetType === CarouselTargetType.EXTERNAL_URL)
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  externalUrl?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsDateString()
  startsAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Transform(({ value }) => emptyStringToUndefined(value))
  @IsDateString()
  endsAt?: string;
}
