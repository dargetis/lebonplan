// src/categories/dto/create-category.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsMongoId } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class CreateCategoryDto {
  @ApiProperty({
    example: 'Électronique',
    description: 'Nom de la catégorie',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Nom') })
  @IsString({ message: validationMessages.isString('Nom') })
  name: string;

  @ApiPropertyOptional({
    example: '60d0fe4f5311236168a109ca',
    description: 'ID MongoDB de la catégorie parente',
  })
  @IsOptional()
  @IsMongoId({ message: validationMessages.isMongoId('ParentId') })
  parentId?: string;
}
