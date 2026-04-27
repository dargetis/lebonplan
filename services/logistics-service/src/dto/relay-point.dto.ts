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
import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import { KycStatusDto } from './kyc.dto';

/** Accepte string ou number, normalise en string (pour lat/lng stockés en string en base). */
function toLatLngString({ value }: { value: unknown }): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'number' && !Number.isNaN(value)) return String(value);
  if (typeof value === 'string') return value;
  return undefined;
}

/** Accepte string ou number, normalise en number. */
function toNumber({ value }: { value: unknown }): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value === 'string') { const n = Number(value); return Number.isNaN(n) ? undefined : n; }
  return undefined;
}

/** Limites alignées sur le schéma DB (integer) et la logistique réelle (pas des flocons de neige). */
const MAX_WEIGHT_GRAMS = 100_000_000; // 100 tonnes, < integer max
const MAX_DIMENSION_CM = 50_000;     // 500 m en cm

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
    minimum: 1,
    maximum: MAX_WEIGHT_GRAMS
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(MAX_WEIGHT_GRAMS)
  packageWeightGrams?: number;

  @ApiPropertyOptional({
    description: 'Hauteur du package pour vérification de compatibilité (en cm)',
    example: 30,
    minimum: 1,
    maximum: MAX_DIMENSION_CM
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(MAX_DIMENSION_CM)
  packageHeightCm?: number;

  @ApiPropertyOptional({
    description: 'Largeur du package pour vérification de compatibilité (en cm)',
    example: 20,
    minimum: 1,
    maximum: MAX_DIMENSION_CM
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(MAX_DIMENSION_CM)
  packageWidthCm?: number;
}

export class CreateRelayPointDto {
  @ApiProperty({
    description:
      'ID du représentant gestionnaire (user ID from users-service). Requis pour la validation. Pour l’endpoint POST /relay-points/become, cette valeur est ignorée et remplacée par l’ID de l’utilisateur connecté.',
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

  @ApiProperty({
    description:
      'Latitude (string ou number acceptés, stocké en string).',
    example: '48.8566'
  })
  @Transform(toLatLngString)
  @IsString()
  @IsNotEmpty()
  latitude: string;

  @ApiProperty({
    description:
      'Longitude (string ou number acceptés, stocké en string).',
    example: '2.3522'
  })
  @Transform(toLatLngString)
  @IsString()
  @IsNotEmpty()
  longitude: string;

  @ApiProperty({
    description: 'Capacité poids maximum en grammes (string ou number acceptés)',
    example: 200000,
    minimum: 1,
    maximum: MAX_WEIGHT_GRAMS
  })
  @Transform(toNumber)
  @IsNumber()
  @Min(1)
  @Max(MAX_WEIGHT_GRAMS)
  capacityWeightGrams: number;

  @ApiProperty({
    description: 'Capacité hauteur maximum en cm (string ou number acceptés)',
    example: 500,
    minimum: 1,
    maximum: MAX_DIMENSION_CM
  })
  @Transform(toNumber)
  @IsNumber()
  @Min(1)
  @Max(MAX_DIMENSION_CM)
  capacityHeightCm: number;

  @ApiProperty({
    description: 'Capacité largeur maximum en cm (string ou number acceptés)',
    example: 500,
    minimum: 1,
    maximum: MAX_DIMENSION_CM
  })
  @Transform(toNumber)
  @IsNumber()
  @Min(1)
  @Max(MAX_DIMENSION_CM)
  capacityWidthCm: number;

  @ApiPropertyOptional({
    description: 'Nom de la personne de contact',
    example: 'Marie Dupont'
  })
  @IsOptional()
  @IsString()
  contactPerson?: string;

  @ApiProperty({
    description: 'Téléphone de contact',
    example: '01 23 45 67 89'
  })
  @IsString()
  @IsNotEmpty()
  contactPhone: string;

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
    description: 'Ville',
    example: 'Paris'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  city?: string;

  @ApiPropertyOptional({
    description: 'Latitude (string ou number acceptés)',
    example: '48.8566'
  })
  @IsOptional()
  @Transform(toLatLngString)
  @IsString()
  latitude?: string;

  @ApiPropertyOptional({
    description: 'Longitude (string ou number acceptés)',
    example: '2.3522'
  })
  @IsOptional()
  @Transform(toLatLngString)
  @IsString()
  longitude?: string;

  @ApiPropertyOptional({
    description: 'Capacité poids maximum en grammes (string ou number acceptés)',
    example: 200000,
    minimum: 1,
    maximum: MAX_WEIGHT_GRAMS
  })
  @IsOptional()
  @Transform(toNumber)
  @IsNumber()
  @Min(1)
  @Max(MAX_WEIGHT_GRAMS)
  capacityWeightGrams?: number;

  @ApiPropertyOptional({
    description: 'Capacité hauteur maximum en cm (string ou number acceptés)',
    example: 500,
    minimum: 1,
    maximum: MAX_DIMENSION_CM
  })
  @IsOptional()
  @Transform(toNumber)
  @IsNumber()
  @Min(1)
  @Max(MAX_DIMENSION_CM)
  capacityHeightCm?: number;

  @ApiPropertyOptional({
    description: 'Capacité largeur maximum en cm (string ou number acceptés)',
    example: 500,
    minimum: 1,
    maximum: MAX_DIMENSION_CM
  })
  @IsOptional()
  @Transform(toNumber)
  @IsNumber()
  @Min(1)
  @Max(MAX_DIMENSION_CM)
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

export class BecomeRelayPointDto extends OmitType(CreateRelayPointDto, ['representantId'] as const) {}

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

  @ApiProperty({
    description: 'Statut KYC du point relais',
    enum: KycStatusDto,
    example: KycStatusDto.PENDING,
  })
  kycStatus: KycStatusDto;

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
