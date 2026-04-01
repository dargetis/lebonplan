import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import {
  PRICING_FAMILIES,
  PRICING_SCOPE_TYPES,
  PRICING_VERSION_STATUSES,
  PricingFamily,
  PricingScopeType,
  PricingVersionStatus,
} from '../../domain/pricing/pricing.types';
import { PRICING_RESOLVE_MODES, PricingResolveMode } from '@lebonplan/shared-pricing';
import { Type } from 'class-transformer';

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

export class PricingResolveQueryDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  key: string;

  @ApiProperty({ enum: PRICING_FAMILIES })
  @IsString()
  @IsIn(PRICING_FAMILIES)
  family: PricingFamily;

  @ApiProperty({ enum: PRICING_RESOLVE_MODES })
  @IsString()
  @IsIn(PRICING_RESOLVE_MODES)
  mode: PricingResolveMode;

  @ApiPropertyOptional({
    description: 'Required when mode is ACTIVE',
    enum: PRICING_SCOPE_TYPES,
  })
  @IsOptional()
  @IsString()
  @IsIn(PRICING_SCOPE_TYPES)
  scopeType?: PricingScopeType;

  @ApiPropertyOptional({
    description: 'Required when mode is ACTIVE and scopeType is AGENCY',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  scopeId?: string;

  @ApiPropertyOptional({
    description: 'Required when mode is REVISION',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  revisionId?: string;
}

export class PricingResolveManyDto {
  @ApiProperty({ type: [PricingResolveQueryDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PricingResolveQueryDto)
  queries: PricingResolveQueryDto[];
}

export class FindAgencyRoutePricingsDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  routeKey: string;

  @ApiProperty({ type: [String], format: 'uuid' })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID(undefined, { each: true })
  agencyIds: string[];
}

export class ResetPricingScopeDto {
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

export class ResetPricingScopeResponseDto {
  @ApiProperty()
  deletedVersionsCount: number;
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

export class PricingResolveResultDto {
  @ApiProperty()
  key: string;

  @ApiProperty({ enum: PRICING_FAMILIES })
  family: PricingFamily;

  @ApiProperty({ enum: PRICING_RESOLVE_MODES })
  mode: PricingResolveMode;

  @ApiProperty()
  found: boolean;

  @ApiPropertyOptional({ type: PricingRevisionDetailDto })
  revision?: PricingRevisionDetailDto;
}

export class PricingResolveManyResponseDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: {
      $ref: '#/components/schemas/PricingResolveResultDto',
    },
  })
  results: Record<string, PricingResolveResultDto>;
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
