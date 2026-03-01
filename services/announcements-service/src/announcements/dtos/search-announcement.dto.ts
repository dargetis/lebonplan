import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString } from 'class-validator';

export class SearchAnnouncementDto {
  @ApiPropertyOptional({
    description: 'Recherche plein‑texte (titre, description, etc.)',
    example: 'iPhone 13',
  })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({
    description: 'Ville',
    example: 'Douala',
  })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({
    description: 'Quartier',
    example: 'Ngousso',
  })
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional({
    description: "ID numérique de l'utilisateur qui a crée l’annonce",
    example: 52,
  })
  @IsOptional()
  @IsNumber()
  sellerId?: number;

  @ApiPropertyOptional({
    description: "Retourne uniquement les annonces mises en favoris par l'utilisateur connecté",
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  favoriteOnly?: boolean;

  @ApiPropertyOptional({
    description: 'Prix minimum (FCFA)',
    example: 10000,
  })
  @IsOptional()
  @IsNumber()
  minPrice?: number;

  @ApiPropertyOptional({
    description: 'Prix maximum (FCFA)',
    example: 250000,
  })
  @IsOptional()
  @IsNumber()
  maxPrice?: number;

  @ApiPropertyOptional({
    description: 'ID d\'une catégorie (un seul)',
    example: '664f6b72609a4c402f302d71',
  })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'IDs de catégories (séparés par des virgules). Inclut les annonces des sous-catégories.',
    example: '664f6b72609a4c402f302d71,664f6b72609a4c402f302d72',
  })
  @IsOptional()
  @IsString()
  categoryIds?: string;

  @ApiPropertyOptional({
    description: 'États (condition) : Neuf, Occasion, Vintage. Plusieurs séparés par virgule.',
    example: 'Neuf,Occasion',
  })
  @IsOptional()
  @IsString()
  condition?: string;

  @ApiPropertyOptional({
    description: 'Champ de tri',
    example: 'createdAt',
  })
  @IsOptional()
  @IsString()
  orderBy?: 'createdAt' | 'price';

  @ApiPropertyOptional({
    description: 'Ordre de tri',
    example: 'desc',
  })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';

  // Pagination
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  page?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsInt()
  limit?: number;
}
