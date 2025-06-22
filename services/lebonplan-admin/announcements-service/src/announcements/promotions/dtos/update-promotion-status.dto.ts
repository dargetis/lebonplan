import { IsEnum } from 'class-validator';
import { PromotionStatus } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class UpdatePromotionStatusDto {
  @ApiProperty({ enum: PromotionStatus })
  @IsEnum(PromotionStatus)
  status: PromotionStatus;
}
