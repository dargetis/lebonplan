// src/categories/dto/update-category.dto.ts

import {
  IsOptional,
  IsString,
  IsMongoId,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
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
    description: 'ID de la catégorie parente (vide = racine)',
  })
  @Transform(({ value }) => (value === '' ? null : value))
  @IsOptional()
  @ValidateIf((_, v) => v != null)
  @IsMongoId({ message: validationMessages.isMongoId('ParentId') })
  parentId?: string | null;
}
