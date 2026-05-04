import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsMongoId,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CarouselReorderItemDto {
  @ApiProperty()
  @IsMongoId()
  id!: string;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  displayOrder!: number;
}

export class ReorderCarouselSlidesDto {
  @ApiProperty({ type: [CarouselReorderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ArrayUnique((item: CarouselReorderItemDto) => item.id)
  @ValidateNested({ each: true })
  @Type(() => CarouselReorderItemDto)
  items!: CarouselReorderItemDto[];
}
