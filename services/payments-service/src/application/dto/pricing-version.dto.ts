import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import {
  PRICING_FAMILIES,
  PRICING_SCOPE_TYPES,
  PRICING_VERSION_STATUSES,
  PricingFamily,
  PricingScopeType,
  PricingVersionStatus,
} from '../../domain/pricing/pricing.types';

export class PricingScopeQueryDto {
  @ApiProperty({ enum: PRICING_FAMILIES })
  @IsString()
  @IsIn(PRICING_FAMILIES)
  family: PricingFamily;

  @ApiProperty({ enum: PRICING_SCOPE_TYPES })
  @IsString()
  @IsIn(PRICING_SCOPE_TYPES)
  scopeType: PricingScopeType;

  @ApiPropertyOptional({
    description: 'Required when scopeType is AGENCY',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  scopeId?: string;
}

export class CreatePricingRevisionDto {
  @ApiProperty({ enum: PRICING_FAMILIES })
  @IsString()
  @IsIn(PRICING_FAMILIES)
  family: PricingFamily;

  @ApiProperty({ enum: PRICING_SCOPE_TYPES })
  @IsString()
  @IsIn(PRICING_SCOPE_TYPES)
  scopeType: PricingScopeType;

  @ApiPropertyOptional({
    description: 'Required when scopeType is AGENCY',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  scopeId?: string;

  @ApiProperty({
    description: 'Business rules payload validated according to family',
    type: 'object',
    additionalProperties: true,
  })
  @IsObject()
  rules: Record<string, unknown>;
}

export class UpdatePricingRevisionDto {
  @ApiProperty({
    description: 'Business rules payload validated according to family',
    type: 'object',
    additionalProperties: true,
  })
  @IsObject()
  rules: Record<string, unknown>;
}

export class InitializeDefaultPricingDto {
  @ApiPropertyOptional({
    description: 'Reset existing revisions before recreating defaults',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  erase?: boolean;
}

export class PricingRevisionSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: PRICING_FAMILIES })
  family: PricingFamily;

  @ApiProperty({ enum: PRICING_SCOPE_TYPES })
  scopeType: PricingScopeType;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  scopeId: string | null;

  @ApiProperty({ description: 'Monotonic revision number for a family + scope' })
  revision: number;

  @ApiProperty({ enum: PRICING_VERSION_STATUSES })
  status: PricingVersionStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  createdBy: string;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  updatedBy: string;

  @ApiPropertyOptional({ nullable: true })
  publishedAt: Date | null;

  @ApiPropertyOptional({ nullable: true })
  publishedBy: string | null;
}

export class PricingRevisionDetailDto extends PricingRevisionSummaryDto {
  @ApiProperty({ type: 'object', additionalProperties: true })
  rules: Record<string, unknown>;
}

export class PricingRevisionPickerDto {
  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  publishedRevisionId: string | null;

  @ApiProperty({ type: [PricingRevisionSummaryDto] })
  revisions: PricingRevisionSummaryDto[];
}

export class InitializeDefaultPricingResponseDto {
  @ApiProperty({ enum: ['INITIALIZE', 'RESET'] })
  mode: 'INITIALIZE' | 'RESET';

  @ApiProperty()
  deletedVersionsCount: number;

  @ApiProperty({ type: [PricingRevisionSummaryDto] })
  createdVersions: PricingRevisionSummaryDto[];

  @ApiPropertyOptional()
  warning?: string;
}
