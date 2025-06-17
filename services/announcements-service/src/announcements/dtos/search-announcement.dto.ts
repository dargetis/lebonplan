import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsString } from 'class-validator';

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
    description: 'ID de la catégorie',
    example: '664f6b72609a4c402f302d71',
  })
  @IsOptional()
  @IsString()
  categoryId?: string;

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
