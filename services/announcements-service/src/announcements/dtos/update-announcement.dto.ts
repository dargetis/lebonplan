import {
  IsOptional,
  IsString,
  IsNumber,
  IsInt,
  Min,
  Max,
  IsMongoId,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';
import { Transform, Type } from 'class-transformer';
import type { AnnouncementPriceDisplayMode } from '@lebonplan/shared-pricing';
import { toOptionalPositiveInt } from '../../common/utils/to-optional-positive-int.util';

function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0' || value === '') return false;
  return false;
}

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
    description: 'Description détaillée de l\'annonce',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Description') })
  description?: string;

  @ApiPropertyOptional({
    example: 'Description complète avec tous les détails du produit...',
    description: 'Description complète de l\'annonce (optionnel)',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Description complète') })
  fullDescription?: string;

  @ApiPropertyOptional({
    example: ['Utilisé 3 mois', 'Aucune rayure'],
    description: 'Détails supplémentaires (sous forme de liste)',
  })
  @IsOptional()
  @IsArray({ message: validationMessages.isArray('À propos') })
  about?: string[];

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
    example: 10,
    description: 'Montant de la remise appliquée avant calcul du prix affiché (nombre ≥ 0)',
  })
  @IsOptional()
  @IsNumber({}, { message: validationMessages.isNumber('Remise') })
  @Min(0, { message: validationMessages.min('Remise', 0) })
  discount?: number;

  @ApiPropertyOptional({
    example: 'Neuf',
    description: 'État du produit (Neuf, Occasion, etc.)',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('État') })
  condition?: string;

  @ApiPropertyOptional({
    example: 4.5,
    description: 'Note de l’état du produit (optionnelle)',
  })
  @IsOptional()
  @IsNumber(
    {},
    { message: validationMessages.isNumber("Évaluation de l'état") },
  )
  conditionRate?: number;

  @ApiPropertyOptional({
    example: ['tech', 'portable', 'apple'],
    description: 'Mots-clés ou tags associés à l’annonce',
  })
  @IsOptional()
  @IsArray({ message: validationMessages.isArray('Tags') })
  tags?: string[];

  @ApiPropertyOptional({
    example: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
    description: 'Liste des URLs des images de l\'annonce',
  })
  @IsOptional()
  @IsArray({ message: validationMessages.isArray('Images') })
  images?: string[];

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

  @ApiPropertyOptional({
    example: 42,
    description: 'Identifiant du vendeur',
  })
  @IsOptional()
  @IsInt({ message: validationMessages.isInt('Identifiant du vendeur') })
  sellerId?: number;

  @ApiPropertyOptional({
    example: 'user_93hsla9dm',
    description: 'Nom d’utilisateur du vendeur',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Nom du vendeur') })
  sellerUsername?: string;

  @ApiPropertyOptional({
    example: 'seller@example.com',
    description: 'Email du vendeur (pour changement de vendeur en édition)',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Email vendeur') })
  sellerEmail?: string;

  @ApiPropertyOptional({
    example: 4.8,
    description: 'Note moyenne du vendeur',
  })
  @IsOptional()
  @IsNumber({}, { message: validationMessages.isNumber('Note vendeur') })
  @Min(0, { message: validationMessages.min('Note vendeur', 0) })
  sellerRate?: number;

  @ApiPropertyOptional({
    example: 12,
    description: 'Nombre d\'avis du vendeur',
  })
  @IsOptional()
  @IsInt({ message: validationMessages.isInt('Nombre d\'avis vendeur') })
  @Min(0, { message: validationMessages.min('Nombre d\'avis vendeur', 0) })
  sellerRateCount?: number;

  @ApiPropertyOptional({
    example: 'https://example.com/avatar.jpg',
    description: 'Photo de profil du vendeur',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Photo de profil vendeur') })
  sellerProfilePicture?: string | null;

  @ApiPropertyOptional({
    example: 'without_commission',
    description: 'Mode d\'affichage du prix (without_commission ou with_commission)',
    enum: ['without_commission', 'with_commission'],
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Mode d\'affichage du prix') })
  priceDisplayMode?: AnnouncementPriceDisplayMode;

  @ApiPropertyOptional({
    description: 'ID de l\'adresse de dépôt du vendeur',
    example: 'addr-uuid-123',
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('ID adresse de dépôt') })
  depositAddressId?: string;

  @ApiPropertyOptional({
    description: 'IDs des points relais préférés configurés par le vendeur (optionnel, tableau vide par défaut)',
    type: [String],
    example: ['rp-bessengue-uuid', 'rp-akwa-uuid'],
  })
  @IsOptional()
  @IsArray({ message: validationMessages.isArray('Points relais préférés') })
  preferredRelayPointIds?: string[];

  @ApiPropertyOptional({ example: 500, description: 'Poids en grammes (optionnel, max 100 000 000)' })
  @IsOptional()
  @Transform(({ value }) => toOptionalPositiveInt(value))
  @IsNumber({}, { message: validationMessages.isNumber('Poids') })
  @Max(100_000_000)
  weightGrams?: number;

  @ApiPropertyOptional({ example: 15, description: 'Longueur en cm (optionnel, max 50 000)' })
  @IsOptional()
  @Transform(({ value }) => toOptionalPositiveInt(value))
  @IsNumber({}, { message: validationMessages.isNumber('Longueur') })
  @Max(50_000)
  lengthCm?: number;

  @ApiPropertyOptional({ example: 7, description: 'Épaisseur en cm (optionnel, max 50 000)' })
  @IsOptional()
  @Transform(({ value }) => toOptionalPositiveInt(value))
  @IsNumber({}, { message: validationMessages.isNumber('Épaisseur') })
  @Max(50_000)
  thicknessCm?: number;

  @ApiPropertyOptional({ example: false, description: 'Livraison gratuite' })
  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean({ message: validationMessages.isBoolean('Livraison gratuite') })
  freeDelivery?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Remise en main propre' })
  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean({ message: validationMessages.isBoolean('Remise en main propre') })
  acceptHandDelivery?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Livraison logistique via la plateforme' })
  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean({ message: validationMessages.isBoolean('Livraison logistique') })
  acceptLogisticsDelivery?: boolean;
}
