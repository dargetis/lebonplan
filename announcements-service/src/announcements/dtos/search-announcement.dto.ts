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
    description: 'Ville ou quartier',
    example: 'Douala',
  })
  @IsOptional()
  @IsString()
  location?: string;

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
