// src/announcements/dto/update-announcement.dto.ts

import {
  IsOptional,
  IsString,
  IsNumber,
  IsInt,
  Min,
  IsMongoId,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class UpdateAnnouncementDto {
  @ApiPropertyOptional({
    example: 'iPhone 14 Pro',
    description: 'Titre de l’annonce',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Titre') })
  title?: string;

  @ApiPropertyOptional({
    example: 'Téléphone en excellent état, vendu avec chargeur et écouteurs.',
    description: 'Description détaillée de l’annonce',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Description') })
  description?: string;

  @ApiPropertyOptional({
    example: 799.99,
    description: 'Prix de l’objet (nombre ≥ 0)',
    minimum: 0,
  })
  @IsOptional()
  @IsNumber({}, { message: validationMessages.isNumber('Prix') })
  @Min(0, { message: validationMessages.min('Prix', 0) })
  price?: number;

  @ApiPropertyOptional({
    example: 'Neuf',
    description: 'État du produit (Neuf, Occasion, etc.)',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('État') })
  condition?: string;

  @ApiPropertyOptional({
    example: '123 Rue de la Paix',
    description: 'Adresse ou zone géographique',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Lieu') })
  location?: string;

  @ApiPropertyOptional({
    example: 'Paris',
    description: 'Ville',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Ville') })
  city?: string;

  @ApiPropertyOptional({
    example: 'Le Marais',
    description: 'Quartier ou arrondissement',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Quartier') })
  district?: string;

  @ApiPropertyOptional({
    example: 'Samsung',
    description: 'Marque du produit',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Marque') })
  brand?: string;

  @ApiPropertyOptional({
    example: 5,
    description: 'Quantité disponible en stock (entier ≥ 0)',
  })
  @IsOptional()
  @IsInt({ message: validationMessages.isInt('Quantité en stock') })
  @Min(0, { message: validationMessages.min('Quantité en stock', 0) })
  stockQuantity?: number;

  @ApiPropertyOptional({
    example: '60d0fe4f5311236168a109ca',
    description: 'ID de la catégorie associée',
  })
  @IsOptional()
  @IsMongoId({ message: validationMessages.isMongoId('ID de catégorie') })
  categoryId?: string;
}
