import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, ValidateNested, IsIn, IsMongoId, IsNumber, Min } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

class PricingRefDto {
  @ApiProperty({ enum: ['ANNOUNCEMENT_PRICING', 'PAYMENT_PROVIDER_PRICING'] })
  @IsString()
  family: 'ANNOUNCEMENT_PRICING' | 'PAYMENT_PROVIDER_PRICING';

  @ApiProperty({ format: 'uuid' })
  @IsString()
  revisionId: string;

  @ApiProperty({ enum: ['GLOBAL', 'AGENCY'] })
  @IsString()
  @IsIn(['GLOBAL', 'AGENCY'])
  scopeType: 'GLOBAL' | 'AGENCY';

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  scopeId?: string | null;
}

export class PreviewAnnouncementPricingDto {
  @ApiProperty({ example: 5000 })
  @Type(() => Number)
  @IsNumber({}, { message: validationMessages.isNumber('Prix') })
  @Min(0, { message: validationMessages.min('Prix', 0) })
  price: number;

  @ApiPropertyOptional({
    example: 0,
    description: 'Montant de la remise appliquée avant calcul du prix affiché',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: validationMessages.isNumber('Remise') })
  @Min(0, { message: validationMessages.min('Remise', 0) })
  discount?: number;

  @ApiPropertyOptional({
    example: 'without_commission',
    enum: ['without_commission', 'with_commission'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['without_commission', 'with_commission'])
  priceDisplayMode?: 'without_commission' | 'with_commission';

  @ApiPropertyOptional({ example: '60d0fe4f5311236168a109ca' })
  @IsOptional()
  @IsMongoId({ message: validationMessages.isMongoId('CategoryId') })
  categoryId?: string;

  @ApiPropertyOptional({ type: [PricingRefDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PricingRefDto)
  pricingRefs?: PricingRefDto[];
}
