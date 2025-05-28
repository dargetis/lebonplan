import {
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsInt,
  Min,
  IsArray,
  IsString as VString,
  IsMongoId,
  ArrayNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';
import { Transform, TransformFnParams } from 'class-transformer';
import { parseToStringArray } from '../../common/utils/parse-to-string-array.util';

export class CreateAnnouncementDto {
  @ApiProperty({ example: 'iPhone 14 Pro', description: "Titre de l'annonce" })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Titre') })
  @VString({ message: validationMessages.isString('Titre') })
  title: string;

  @ApiProperty({
    example: 'Téléphone en excellent état, vendu avec accessoires.',
    description: 'Description détaillée de l’annonce',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Description') })
  @VString({ message: validationMessages.isString('Description') })
  description: string;

  @ApiProperty({
    example: 1000,
    description: "Prix de l'objet (nombre ≥ 0)",
    minimum: 0,
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Prix') })
  @IsNumber({}, { message: validationMessages.isNumber('Prix') })
  @Min(0, { message: validationMessages.min('Prix', 0) })
  price: number;

  @ApiProperty({
    example: 'Neuf',
    description: 'État du produit (Neuf, Occasion, etc.)',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('État') })
  @VString({ message: validationMessages.isString('État') })
  condition: string;

  @ApiProperty({
    example: '123 Rue de la Paix',
    description: 'Localisation ou adresse',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Localisation') })
  @VString({ message: validationMessages.isString('Localisation') })
  location: string;

  @ApiProperty({ example: 'Paris', description: 'Ville' })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Ville') })
  @VString({ message: validationMessages.isString('Ville') })
  city: string;

  @ApiProperty({
    example: 'Le Marais',
    description: 'Quartier ou arrondissement',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Quartier') })
  @VString({ message: validationMessages.isString('Quartier') })
  district: string;

  @ApiProperty({ example: 'Samsung', description: 'Marque du produit' })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Marque') })
  @VString({ message: validationMessages.isString('Marque') })
  brand: string;

  @ApiPropertyOptional({
    example: 5,
    description: 'Quantité disponible en stock (entier ≥ 1)',
  })
  @IsOptional()
  @IsInt({ message: validationMessages.isInt('Quantité en stock') })
  @Min(1, { message: validationMessages.min('Quantité en stock', 1) })
  stockQuantity?: number;

  @ApiProperty({
    example: 42,
    description: "ID numérique de l'utilisateur qui crée l’annonce",
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('UserId') })
  @IsInt({ message: validationMessages.isInt('UserId') })
  userId: number;

  @ApiProperty({
    example: '60d0fe4f5311236168a109ca',
    description: 'ID de la catégorie (ObjectId MongoDB)',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('CategoryId') })
  @IsMongoId({ message: validationMessages.isMongoId('CategoryId') })
  categoryId: string;

  @IsOptional()
  @ApiProperty({
    description: 'Mots-clés / tags',
    type: [String],
    example: ['VueJS', 'TypeScript'],
  })
  @IsArray({ message: validationMessages.isArray('About') })
  @ArrayNotEmpty()
  @Transform(({ value }) => parseToStringArray(value))
  @VString({ each: true, message: validationMessages.isString('About') })
  about?: string[];
}
