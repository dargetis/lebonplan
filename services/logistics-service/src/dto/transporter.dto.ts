import { IsString, IsNotEmpty, IsEnum, IsInt, IsOptional, IsBoolean, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/** Capacité poids max en grammes, aligné schéma DB (integer). */
const MAX_WEIGHT_GRAMS = 100_000_000; // 100 tonnes

export enum TransporterType {
  TAXI = 'TAXI',
  MOTO = 'MOTO',
  VELO = 'VELO',
  CARGO = 'CARGO',
  BUS = 'BUS',
  CAMION = 'CAMION',
}

export enum TransporterStatus {
  ENCOURSE = 'ENCOURSE',
  LIBRE = 'LIBRE',
}

export class CreateTransporterDto {
  @ApiProperty({
    description:
      'ID du représentant (utilisateur). Requis pour la validation. Pour l’endpoint POST /transporters/become, cette valeur est ignorée et remplacée par l’ID de l’utilisateur connecté.',
    example: 'user-uuid-v4',
  })
  @IsString()
  @IsNotEmpty()
  representantId: string;

  @ApiProperty({ description: 'Nom du transporteur', example: 'Transport Express' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Type de transporteur', enum: TransporterType })
  @IsEnum(TransporterType)
  type: TransporterType;

  @ApiProperty({ description: 'Capacité de poids (grammes, limite alignée schéma DB)', example: 50000, maximum: MAX_WEIGHT_GRAMS })
  @IsInt()
  @Min(1)
  @Max(MAX_WEIGHT_GRAMS)
  capacityWeight: number;

  @ApiProperty({ description: 'Hauteur maximale (cm)', example: '100' })
  @IsString()
  @IsNotEmpty()
  capacityHeight: string;

  @ApiProperty({ description: 'Largeur maximale (cm)', example: '80' })
  @IsString()
  @IsNotEmpty()
  capacityWidth: string;

  @ApiProperty({ description: 'Zones desservies', example: 'Douala, Yaoundé' })
  @IsString()
  @IsNotEmpty()
  zones: string;

  @ApiProperty({ description: 'Numéro de téléphone', example: '+237690000000', required: false })
  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({ description: 'Email', example: 'contact@transport.com', required: false })
  @IsString()
  @IsOptional()
  email?: string;

  @ApiProperty({ description: 'Numéro de licence', example: 'LIC123456', required: false })
  @IsString()
  @IsOptional()
  licenseNumber?: string;

  @ApiProperty({ description: 'Informations sur le véhicule', required: false })
  @IsString()
  @IsOptional()
  vehicleInfo?: string;

  @ApiProperty({ description: 'Statut du transporteur', enum: TransporterStatus, required: false })
  @IsEnum(TransporterStatus)
  @IsOptional()
  status?: TransporterStatus;

  @ApiProperty({ description: 'Localisation actuelle', required: false })
  @IsString()
  @IsOptional()
  currentLocation?: string;

  @ApiProperty({ description: 'Disponibilité', example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}

export class UpdateTransporterDto {
  @ApiProperty({ description: 'ID du représentant (utilisateur)', required: false })
  @IsString()
  @IsOptional()
  representantId?: string;

  @ApiProperty({ description: 'Nom du transporteur', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'Type de transporteur', enum: TransporterType, required: false })
  @IsEnum(TransporterType)
  @IsOptional()
  type?: TransporterType;

  @ApiProperty({ description: 'Capacité de poids (grammes, limite alignée schéma DB)', required: false, maximum: MAX_WEIGHT_GRAMS })
  @IsInt()
  @Min(1)
  @Max(MAX_WEIGHT_GRAMS)
  @IsOptional()
  capacityWeight?: number;

  @ApiProperty({ description: 'Hauteur maximale (cm)', required: false })
  @IsString()
  @IsOptional()
  capacityHeight?: string;

  @ApiProperty({ description: 'Largeur maximale (cm)', required: false })
  @IsString()
  @IsOptional()
  capacityWidth?: string;

  @ApiProperty({ description: 'Zones desservies', required: false })
  @IsString()
  @IsOptional()
  zones?: string;

  @ApiProperty({ description: 'Numéro de téléphone', required: false })
  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({ description: 'Email', required: false })
  @IsString()
  @IsOptional()
  email?: string;

  @ApiProperty({ description: 'Numéro de licence', required: false })
  @IsString()
  @IsOptional()
  licenseNumber?: string;

  @ApiProperty({ description: 'Informations sur le véhicule', required: false })
  @IsString()
  @IsOptional()
  vehicleInfo?: string;

  @ApiProperty({ description: 'Statut du transporteur', enum: TransporterStatus, required: false })
  @IsEnum(TransporterStatus)
  @IsOptional()
  status?: TransporterStatus;

  @ApiProperty({ description: 'Localisation actuelle', required: false })
  @IsString()
  @IsOptional()
  currentLocation?: string;

  @ApiProperty({ description: 'Disponibilité', required: false })
  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}
