// src/categories/dto/update-category.dto.ts

import { IsOptional, IsString, IsMongoId } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class UpdateCategoryDto {
  @ApiPropertyOptional({
    example: 'Smartphones',
    description: 'Nom de la catégorie',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Nom de catégorie') })
  name?: string;

  @ApiPropertyOptional({
    example: '60d0fe4f5311236168a109ca',
    description: 'ID de la catégorie parente (ObjectId MongoDB)',
  })
  @IsOptional()
  @IsMongoId({ message: validationMessages.isMongoId('ParentId') })
  parentId?: string;
}
