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
    example: 'Catégorie pour les appareils électroniques grand public',
    description: 'Description de la catégorie',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Description') })
  description: string;

  @ApiPropertyOptional({
    example: '60d0fe4f5311236168a109ca',
    description: 'ID MongoDB de la catégorie parente',
  })
  @IsOptional()
  @IsMongoId({ message: validationMessages.isMongoId('ParentId') })
  parentId?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.lebonplan.cm/categories/electronique.png',
    description: "URL de l'image représentative de la catégorie",
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Image') })
  image?: string;
}
