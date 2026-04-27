import { IsString, IsNotEmpty, IsEmail, IsBoolean, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { KycStatusDto } from './kyc.dto';

export class CreateAgencyDto {
  @ApiProperty({ description: 'ID du propriétaire (user avec rôle agency_owner)', example: 'user-uuid-123' })
  @IsString()
  @IsNotEmpty()
  ownerId: string;

  @ApiProperty({ description: 'Nom de l\'agence', example: 'FINEX Transport' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Description de l\'agence', example: 'Société de transport inter-ville', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Numéro de téléphone', example: '+237690000000' })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({ description: 'Email de contact', example: 'contact@finex.cm' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'Adresse du siège social', example: '123 Avenue du Commerce, Bonanjo' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ description: 'Ville du siège', example: 'Douala' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ description: 'Numéro de licence transport', example: 'TL-2024-0042' })
  @IsString()
  @IsNotEmpty()
  licenseNumber: string;

  @ApiProperty({ description: 'Métadonnées additionnelles (JSONB)', required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiProperty({ description: 'Agence active', example: true, required: false, default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ description: 'Statut KYC agence', enum: KycStatusDto, required: false })
  @IsOptional()
  kycStatus?: KycStatusDto;
}

export class UpdateAgencyDto {
  @ApiProperty({ description: 'Nom de l\'agence', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'Description de l\'agence', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Numéro de téléphone', required: false })
  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({ description: 'Email de contact', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ description: 'Adresse du siège social', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ description: 'Ville du siège', required: false })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiProperty({ description: 'Numéro de licence transport', required: false })
  @IsString()
  @IsOptional()
  licenseNumber?: string;

  @ApiProperty({ description: 'Métadonnées additionnelles (JSONB)', required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiProperty({ description: 'Agence active', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ description: 'Statut KYC agence', enum: KycStatusDto, required: false })
  @IsOptional()
  kycStatus?: KycStatusDto;
}

// Ces DTOs ne sont plus utilisés - on utilise directement CreateTransporterDto et CreateRelayPointDto
// export class AddTransporterToAgencyDto {
//   @ApiProperty({ description: 'ID du transporteur à ajouter', example: 'transporter-uuid-456' })
//   @IsString()
//   @IsNotEmpty()
//   transporterId: string;
// }

// export class AddRelayPointToAgencyDto {
//   @ApiProperty({ description: 'ID du point relais à ajouter', example: 'relay-point-uuid-789' })
//   @IsString()
//   @IsNotEmpty()
//   relayPointId: string;
// }

export class RegisterAgencyDto {
  @ApiProperty({ description: 'Nom de l\'agence', example: 'FINEX Transport' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Description de l\'agence', example: 'Société de transport inter-ville', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Numéro de téléphone', example: '+237690000000' })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({ description: 'Email de contact', example: 'contact@finex.cm' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'Adresse du siège social', example: '123 Avenue du Commerce, Bonanjo' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ description: 'Ville du siège', example: 'Douala' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ description: 'Numéro de licence transport', example: 'TL-2024-0042' })
  @IsString()
  @IsNotEmpty()
  licenseNumber: string;

  @ApiProperty({ description: 'Métadonnées additionnelles (JSONB)', required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
