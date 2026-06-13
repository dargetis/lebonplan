import {
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsInt,
  Min,
  Max,
  IsArray,
  IsString as VString,
  IsMongoId,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';
import { Transform, Type } from 'class-transformer';
import { parseToStringArray } from '../../common/utils/parse-to-string-array.util';
import { toOptionalPositiveInt } from '../../common/utils/to-optional-positive-int.util';
import type { AnnouncementPriceDisplayMode } from '@lebonplan/shared-pricing';

function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0' || value === '') return false;
  return false;
}
import { IsFileArray } from '../../common/utils/is-file-array.util';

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

  @ApiPropertyOptional({
    example: '<p>Description détaillée avec <strong>HTML</strong>.</p>',
    description: 'Description complète en HTML (WYSIWYG, optionnel)',
  })
  @IsOptional()
  @VString({ message: validationMessages.isString('fullDescription') })
  fullDescription?: string;

  @ApiProperty({
    example: 1000,
    description: "Prix de l'objet (nombre ≥ 0)",
    minimum: 0,
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Prix') })
  @Type(() => Number)
  @IsNumber({}, { message: validationMessages.isNumber('Prix') })
  @Min(0, { message: validationMessages.min('Prix', 0) })
  price: number;

  @ApiPropertyOptional({
    example: 10,
    description: 'Montant de la remise appliquée avant calcul du prix affiché (nombre ≥ 0)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: validationMessages.isNumber('Remise') })
  @Min(0, { message: validationMessages.min('Remise', 0) })
  discount?: number;

  @ApiProperty({ example: 'Neuf', description: 'État du produit' })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('État') })
  @VString({ message: validationMessages.isString('État') })
  condition: string;

  @ApiPropertyOptional({
    example: 4.5,
    description: 'Évaluation de l’état du produit (facultatif)',
  })
  @IsOptional()
  @IsNumber(
    {},
    { message: validationMessages.isNumber("Évaluation de l'état") },
  )
  conditionRate?: number;

  @ApiProperty({ example: 'Paris', description: 'Ville' })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Ville') })
  @VString({ message: validationMessages.isString('Ville') })
  city: string;

  @ApiProperty({ example: 'Le Marais', description: 'Quartier' })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Quartier') })
  @VString({ message: validationMessages.isString('Quartier') })
  district: string;

  @ApiPropertyOptional({ example: 'Samsung', description: 'Marque du produit (optionnel)' })
  @IsOptional()
  @VString({ message: validationMessages.isString('Marque') })
  brand?: string;

  @ApiPropertyOptional({
    example: 5,
    description: 'Quantité disponible en stock (entier ≥ 1)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: validationMessages.isInt('Quantité en stock') })
  @Min(1, { message: validationMessages.min('Quantité en stock', 1) })
  stockQuantity?: number;

  @ApiProperty({
    example: '60d0fe4f5311236168a109ca',
    description: 'ID de la catégorie (ObjectId MongoDB)',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('CategoryId') })
  @IsMongoId({ message: validationMessages.isMongoId('CategoryId') })
  categoryId: string;

  @ApiProperty({
    description: 'Mots-clés / tags',
    type: [String],
    example: ['neuf', 'smartphone'],
  })
  @IsOptional()
  @IsArray({ message: validationMessages.isArray('Tags') })
  @Transform(({ value }) => parseToStringArray(value))
  @VString({ each: true, message: validationMessages.isString('Tag') })
  tags?: string[];

  @ApiPropertyOptional({
    example: 400,
    description: 'Poids du produit en grammes (optionnel, max 100 000 000 g)',
  })
  @IsOptional()
  @Transform(({ value }) => toOptionalPositiveInt(value))
  @IsNumber({}, { message: validationMessages.isNumber('Poids') })
  @Max(100_000_000)
  weightGrams?: number;

  @ApiPropertyOptional({
    example: 15,
    description: 'Longueur du produit en centimètres (optionnel, max 50 000 cm)',
  })
  @IsOptional()
  @Transform(({ value }) => toOptionalPositiveInt(value))
  @IsNumber({}, { message: validationMessages.isNumber('Longueur') })
  @Max(50_000)
  lengthCm?: number;

  @ApiPropertyOptional({
    example: 7,
    description: 'Épaisseur du produit en centimètres (optionnel, max 50 000 cm)',
  })
  @IsOptional()
  @Transform(({ value }) => toOptionalPositiveInt(value))
  @IsNumber({}, { message: validationMessages.isNumber('Épaisseur') })
  @Max(50_000)
  thicknessCm?: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Livraison gratuite disponible',
  })
  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean({ message: validationMessages.isBoolean('Livraison gratuite') })
  freeDelivery?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Accepte la remise en main propre',
  })
  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean({ message: validationMessages.isBoolean('Remise en main propre') })
  acceptHandDelivery?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Accepte la livraison via la logistique de la plateforme',
  })
  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean({ message: validationMessages.isBoolean('Livraison logistique') })
  acceptLogisticsDelivery?: boolean;

  @ApiPropertyOptional({
    example: 'XAF',
    description: 'Devise utilisée pour le prix (XAF, EUR, USD, etc.)',
  })
  @IsOptional()
  @VString({ message: validationMessages.isString('Devise') })
  currency?: string;

  @ApiPropertyOptional({
    example: 'without_commission',
    description: 'Mode d\'affichage du prix (without_commission ou with_commission)',
    enum: ['without_commission', 'with_commission'],
  })
  @IsOptional()
  @VString({ message: validationMessages.isString('Mode d\'affichage du prix') })
  priceDisplayMode?: AnnouncementPriceDisplayMode;

  /** Vendeur (contexte admin) : champs éclatés. Si aucun n’est envoyé, on utilise l’utilisateur connecté. Si l’un est envoyé, sellerId, sellerUsername et sellerEmail sont requis. */
  @ApiPropertyOptional({ example: 42, description: 'ID du vendeur' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: validationMessages.isInt('ID vendeur') })
  sellerId?: number;

  @ApiPropertyOptional({ example: 'user_abc', description: 'Username du vendeur' })
  @IsOptional()
  @VString({ message: validationMessages.isString('Username vendeur') })
  sellerUsername?: string;

  @ApiPropertyOptional({ example: 'seller@example.com', description: 'Email du vendeur' })
  @IsOptional()
  @VString({ message: validationMessages.isString('Email vendeur') })
  sellerEmail?: string;

  @ApiPropertyOptional({ example: 4.5, description: 'Note moyenne du vendeur' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: validationMessages.isNumber('Note vendeur') })
  @Min(0, { message: validationMessages.min('Note vendeur', 0) })
  sellerRate?: number;

  @ApiPropertyOptional({ example: 12, description: 'Nombre d\'avis du vendeur' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: validationMessages.isInt('Nombre d\'avis vendeur') })
  @Min(0, { message: validationMessages.min('Nombre d\'avis vendeur', 0) })
  sellerRateCount?: number;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg', description: 'Photo de profil du vendeur' })
  @IsOptional()
  @VString({ message: validationMessages.isString('Photo de profil vendeur') })
  sellerProfilePicture?: string | null;

  @ApiProperty({
    description: 'ID de l\'adresse de dépôt du vendeur (requis uniquement si la livraison logistique est activée)',
    example: 'addr-uuid-123',
  })
  @IsOptional()
  @VString({ message: validationMessages.isString('ID adresse de dépôt') })
  depositAddressId?: string;

  @ApiPropertyOptional({
    description: 'IDs des points relais préférés configurés par le vendeur (optionnel, tableau vide par défaut)',
    type: [String],
    example: ['rp-bessengue-uuid', 'rp-akwa-uuid'],
  })
  @IsOptional()
  @IsArray({ message: validationMessages.isArray('Points relais préférés') })
  @Transform(({ value }) => parseToStringArray(value))
  @VString({ each: true, message: validationMessages.isString('ID point relais') })
  preferredRelayPointIds?: string[];

  @ApiPropertyOptional({
    type: 'array',
    items: {
      type: 'string',
      format: 'binary',
    },
    description: "Jusqu'à 5 images",
  })
  @IsOptional()
  @IsFileArray({ message: 'Les images doivent être des fichiers valides' })
  images?: Express.Multer.File[];
}
