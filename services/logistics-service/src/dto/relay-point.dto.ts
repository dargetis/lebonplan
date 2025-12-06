import {
  IsOptional,
  IsString,
  IsNumber,
  Min,
  Max,
  IsEnum,
  ValidateIf,
  IsNotEmpty
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SearchRelayPointsDto {
  @ApiPropertyOptional({
    description: 'Adresse pour recherche textuelle',
    example: '123 Rue de la République, Paris'
  })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({
    description: 'Ville ou quartier pour recherche textuelle',
    example: 'Paris 11ème'
  })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({
    description: 'Latitude pour recherche géolocalisée',
    example: 48.8566,
    minimum: -90,
    maximum: 90
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({
    description: 'Longitude pour recherche géolocalisée',
    example: 2.3522,
    minimum: -180,
    maximum: 180
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({
    description: 'Rayon de recherche en kilomètres (uniquement avec coordonnées)',
    example: 5,
    minimum: 1,
    maximum: 50,
    default: 10
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  @ValidateIf((obj) => obj.latitude && obj.longitude)
  radiusKm?: number;

  @ApiPropertyOptional({
    description: 'Poids du package pour vérification de compatibilité (en grammes)',
    example: 2500,
    minimum: 100,
    maximum: 100000
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(100000)
  packageWeightGrams?: number;

  @ApiPropertyOptional({
    description: 'Hauteur du package pour vérification de compatibilité (en cm)',
    example: 30,
    minimum: 1,
    maximum: 200
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(200)
  packageHeightCm?: number;

  @ApiPropertyOptional({
    description: 'Largeur du package pour vérification de compatibilité (en cm)',
    example: 20,
    minimum: 1,
    maximum: 200
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(200)
  packageWidthCm?: number;
}

export class CreateRelayPointDto {
  @ApiProperty({
    description: 'ID du représentant gestionnaire (user ID from users-service)',
    example: 'user-uuid-v4-string'
  })
  @IsString()
  @IsNotEmpty()
  representantId: string;

  @ApiProperty({
    description: 'Nom du point relais',
    example: 'Tabac de la République'
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Adresse complète',
    example: '123 Rue de la République, 75011 Paris'
  })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({
    description: 'Ville',
    example: 'Paris'
  })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiPropertyOptional({
    description: 'Latitude',
    example: 48.8566
  })
  @IsOptional()
  @IsString()
  latitude?: string;

  @ApiPropertyOptional({
    description: 'Longitude',
    example: 2.3522
  })
  @IsOptional()
  @IsString()
  longitude?: string;

  @ApiProperty({
    description: 'Capacité poids maximum en grammes (doit être >= 100g, recommandé >= 100000g pour accepter les packages max)',
    example: 200000,
    minimum: 100,
    maximum: 1000000
  })
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(1000000)
  capacityWeightGrams: number;

  @ApiProperty({
    description: 'Capacité hauteur maximum en cm (doit être >= 1cm, recommandé >= 200cm pour accepter les packages max)',
    example: 250,
    minimum: 1,
    maximum: 500
  })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(500)
  capacityHeightCm: number;

  @ApiProperty({
    description: 'Capacité largeur maximum en cm (doit être >= 1cm, recommandé >= 200cm pour accepter les packages max)',
    example: 250,
    minimum: 1,
    maximum: 500
  })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(500)
  capacityWidthCm: number;

  @ApiPropertyOptional({
    description: 'Nom de la personne de contact',
    example: 'Marie Dupont'
  })
  @IsOptional()
  @IsString()
  contactPerson?: string;

  @ApiPropertyOptional({
    description: 'Téléphone de contact',
    example: '01 23 45 67 89'
  })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiPropertyOptional({
    description: 'Email de contact',
    example: 'contact@tabac-republique.fr'
  })
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiPropertyOptional({
    description: 'Horaires d\'ouverture',
    example: 'Lu-Ve: 8h-19h, Sa: 9h-17h'
  })
  @IsOptional()
  @IsString()
  openingHours?: string;

  @ApiPropertyOptional({
    description: 'Instructions spéciales',
    example: 'Sonner à l\'entrée de service'
  })
  @IsOptional()
  @IsString()
  specialInstructions?: string;
}

export class UpdateRelayPointDto {
  @ApiPropertyOptional({
    description: 'ID du représentant gestionnaire (user ID from users-service)',
    example: 'user-uuid-v4-string'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  representantId?: string;

  @ApiPropertyOptional({
    description: 'Nom du point relais',
    example: 'Tabac de la République'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({
    description: 'Adresse complète',
    example: '123 Rue de la République, 75011 Paris'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  address?: string;

  @ApiPropertyOptional({
    description: 'Latitude',
    example: 48.8566
  })
  @IsOptional()
  @IsString()
  latitude?: string;

  @ApiPropertyOptional({
    description: 'Longitude',
    example: 2.3522
  })
  @IsOptional()
  @IsString()
  longitude?: string;

  @ApiPropertyOptional({
    description: 'Capacité poids maximum en grammes (doit être >= 100g, recommandé >= 100000g pour accepter les packages max)',
    example: 200000,
    minimum: 100,
    maximum: 1000000
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(1000000)
  capacityWeightGrams?: number;

  @ApiPropertyOptional({
    description: 'Capacité hauteur maximum en cm (doit être >= 1cm, recommandé >= 200cm pour accepter les packages max)',
    example: 250,
    minimum: 1,
    maximum: 500
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(500)
  capacityHeightCm?: number;

  @ApiPropertyOptional({
    description: 'Capacité largeur maximum en cm (doit être >= 1cm, recommandé >= 200cm pour accepter les packages max)',
    example: 250,
    minimum: 1,
    maximum: 500
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(500)
  capacityWidthCm?: number;

  @ApiPropertyOptional({
    description: 'Nom de la personne de contact',
    example: 'Marie Dupont'
  })
  @IsOptional()
  @IsString()
  contactPerson?: string;

  @ApiPropertyOptional({
    description: 'Téléphone de contact',
    example: '01 23 45 67 89'
  })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiPropertyOptional({
    description: 'Email de contact',
    example: 'contact@tabac-republique.fr'
  })
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiPropertyOptional({
    description: 'Statut du point relais',
    enum: ['active', 'maintenance', 'full'],
    example: 'active'
  })
  @IsOptional()
  @IsEnum(['active', 'maintenance', 'full'])
  status?: 'active' | 'maintenance' | 'full';

  @ApiPropertyOptional({
    description: 'Horaires d\'ouverture',
    example: 'Lu-Ve: 8h-19h, Sa: 9h-17h'
  })
  @IsOptional()
  @IsString()
  openingHours?: string;

  @ApiPropertyOptional({
    description: 'Instructions spéciales',
    example: 'Sonner à l\'entrée de service'
  })
  @IsOptional()
  @IsString()
  specialInstructions?: string;
}

export class RelayPointResponseDto {
  @ApiProperty({
    description: 'ID unique du point relais',
    example: 'uuid-v4-string'
  })
  id: string;

  @ApiProperty({
    description: 'ID du représentant gestionnaire',
    example: 'user-uuid-v4-string'
  })
  representantId: string;

  @ApiProperty({
    description: 'Nom du point relais',
    example: 'Tabac de la République'
  })
  name: string;

  @ApiProperty({
    description: 'Adresse complète',
    example: '123 Rue de la République, 75011 Paris'
  })
  address: string;

  @ApiPropertyOptional({
    description: 'Latitude',
    example: 48.8566
  })
  latitude?: string;

  @ApiPropertyOptional({
    description: 'Longitude',
    example: 2.3522
  })
  longitude?: string;

  @ApiProperty({
    description: 'Capacité poids maximum en grammes',
    example: 20000
  })
  capacityWeightGrams: number;

  @ApiProperty({
    description: 'Capacité hauteur maximum en cm',
    example: 50
  })
  capacityHeightCm: number;

  @ApiProperty({
    description: 'Capacité largeur maximum en cm',
    example: 50
  })
  capacityWidthCm: number;

  @ApiPropertyOptional({
    description: 'Nom de la personne de contact',
    example: 'Marie Dupont'
  })
  contactPerson?: string;

  @ApiPropertyOptional({
    description: 'Téléphone de contact',
    example: '01 23 45 67 89'
  })
  contactPhone?: string;

  @ApiPropertyOptional({
    description: 'Email de contact',
    example: 'contact@tabac-republique.fr'
  })
  contactEmail?: string;

  @ApiProperty({
    description: 'Statut du point relais',
    enum: ['active', 'inactive', 'maintenance', 'full'],
    example: 'active'
  })
  status: string;

  @ApiPropertyOptional({
    description: 'Horaires d\'ouverture',
    example: 'Lu-Ve: 8h-19h, Sa: 9h-17h'
  })
  openingHours?: string;

  @ApiPropertyOptional({
    description: 'Instructions spéciales',
    example: 'Sonner à l\'entrée de service'
  })
  specialInstructions?: string;
}

export class SearchRelayPointsResponseDto {
  @ApiProperty({
    description: 'Liste des points relais trouvés',
    type: [RelayPointResponseDto]
  })
  relayPoints: RelayPointResponseDto[];

  @ApiProperty({
    description: 'Nombre total de résultats',
    example: 5
  })
  total: number;

  @ApiProperty({
    description: 'Paramètres de recherche utilisés',
    type: SearchRelayPointsDto
  })
  searchParams: SearchRelayPointsDto;
}