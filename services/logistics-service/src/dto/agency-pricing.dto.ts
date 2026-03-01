import { IsNotEmpty, IsNumber, IsBoolean, IsOptional, IsUUID, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/** Poids max en grammes aligné schéma DB (integer). */
const MAX_WEIGHT_GRAMS = 100_000_000; // 100 tonnes

export class CreateAgencyPricingDto {
  @ApiProperty({ description: 'ID de l\'agence', example: 'uuid-v4' })
  @IsUUID()
  @IsNotEmpty()
  agencyId: string;

  @ApiProperty({ description: 'ID du point relais de départ', example: 'uuid-v4' })
  @IsUUID()
  @IsNotEmpty()
  fromRelayPointId: string;

  @ApiProperty({ description: 'ID du point relais d\'arrivée', example: 'uuid-v4' })
  @IsUUID()
  @IsNotEmpty()
  toRelayPointId: string;

  @ApiProperty({ description: 'Prix par gramme en FCFA', example: 1 })
  @IsNumber()
  @Min(0)
  pricePerGramFCFA: number;

  @ApiProperty({ description: 'Poids maximum en grammes (limite alignée schéma DB)', example: 50000, maximum: MAX_WEIGHT_GRAMS })
  @IsNumber()
  @Min(0)
  @Max(MAX_WEIGHT_GRAMS)
  maxWeightGrams: number;

  @ApiProperty({ description: 'Durée estimée en jours', example: 2 })
  @IsNumber()
  @Min(0)
  estimatedDays: number;

  @ApiProperty({ description: 'Tarif actif', example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateAgencyPricingDto {
  @ApiProperty({ description: 'Prix par gramme en FCFA', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  pricePerGramFCFA?: number;

  @ApiProperty({ description: 'Poids maximum en grammes (limite alignée schéma DB)', required: false, maximum: MAX_WEIGHT_GRAMS })
  @IsNumber()
  @Min(0)
  @Max(MAX_WEIGHT_GRAMS)
  @IsOptional()
  maxWeightGrams?: number;

  @ApiProperty({ description: 'Durée estimée en jours', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedDays?: number;

  @ApiProperty({ description: 'Tarif actif', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
