import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PromotionType } from '@generated/prisma';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePromotionDto {
  @ApiProperty({ enum: PromotionType })
  @IsEnum(PromotionType)
  type: PromotionType;

  @ApiProperty()
  @IsString()
  startDate: string;

  @ApiProperty()
  @IsString()
  endDate: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  paymentId?: string;
}
