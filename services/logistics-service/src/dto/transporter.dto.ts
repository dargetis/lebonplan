import { IsString, IsNotEmpty, IsEnum, IsInt, IsOptional, IsBoolean, IsArray, ArrayNotEmpty, Min, Max } from 'class-validator';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { KycStatusDto } from './kyc.dto';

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

export { KycStatusDto };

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

  @ApiProperty({ description: 'Capacité de poids maximale en grammes', example: 50000, maximum: MAX_WEIGHT_GRAMS })
  @IsInt()
  @Min(1)
  @Max(MAX_WEIGHT_GRAMS)
  capacityWeightGrams: number;

  @ApiProperty({ description: 'Hauteur maximale en centimètres', example: 100 })
  @IsInt()
  @Min(1)
  capacityHeightCm: number;

  @ApiProperty({ description: 'Largeur maximale en centimètres', example: 80 })
  @IsInt()
  @Min(1)
  capacityWidthCm: number;

  @ApiProperty({ description: 'Zones desservies (liste de clés de ville, ex: ["cm:douala", "cm:yaounde"])', example: ['cm:douala', 'cm:yaounde'] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  zones: string[];

  @ApiProperty({ description: 'Numéro de téléphone', example: '+237690000000' })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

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

  @ApiProperty({ description: 'Capacité de poids maximale en grammes', required: false, maximum: MAX_WEIGHT_GRAMS })
  @IsInt()
  @Min(1)
  @Max(MAX_WEIGHT_GRAMS)
  @IsOptional()
  capacityWeightGrams?: number;

  @ApiProperty({ description: 'Hauteur maximale en centimètres', required: false })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacityHeightCm?: number;

  @ApiProperty({ description: 'Largeur maximale en centimètres', required: false })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacityWidthCm?: number;

  @ApiProperty({ description: 'Zones desservies (liste de clés de ville)', required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  zones?: string[];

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

export class BecomeTransporterDto extends OmitType(CreateTransporterDto, ['representantId'] as const) {}
