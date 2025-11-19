import { IsString, IsNotEmpty, IsNumber, IsBoolean, IsOptional, IsUUID, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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

  @ApiProperty({ description: 'Prix par kg en FCFA', example: 1000 })
  @IsNumber()
  @Min(0)
  pricePerKgFCFA: number;

  @ApiProperty({ description: 'Poids maximum en kg', example: 50 })
  @IsNumber()
  @Min(0)
  maxWeightKg: number;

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
  @ApiProperty({ description: 'Prix par kg en FCFA', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  pricePerKgFCFA?: number;

  @ApiProperty({ description: 'Poids maximum en kg', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  maxWeightKg?: number;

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
