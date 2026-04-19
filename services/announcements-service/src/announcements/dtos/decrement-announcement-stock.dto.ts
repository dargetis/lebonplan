import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsMongoId, Min, ValidateNested } from 'class-validator';

export class DecrementAnnouncementStockItemDto {
  @IsMongoId({ message: 'announcementId doit être un ObjectId Mongo valide' })
  announcementId: string;

  @Type(() => Number)
  @IsInt({ message: 'quantity doit être un entier' })
  @Min(1, { message: 'quantity doit être supérieur ou égal à 1' })
  quantity: number;
}

export class DecrementAnnouncementStockBatchDto {
  @IsArray({ message: 'items doit être un tableau' })
  @ArrayMinSize(1, { message: 'items doit contenir au moins une entrée' })
  @ValidateNested({ each: true })
  @Type(() => DecrementAnnouncementStockItemDto)
  items: DecrementAnnouncementStockItemDto[];
}
