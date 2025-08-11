import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsOptional,
  IsEnum,
  MinLength,
  MaxLength,
  Matches
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

// Enum pour les statuts de package
export enum PackageStatus {
  CREATED = 'CREATED',
  DEPOSITED = 'DEPOSITED',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  RETURNED = 'RETURNED'
}

// Enum pour les rôles de scanner
export enum ScannerRole {
  SELLER = 'SELLER',
  BUYER = 'BUYER',
  TRANSPORTER = 'TRANSPORTER',
  RELAY_POINT = 'RELAY_POINT'
}

// DTO pour création de package
export class CreatePackageDto {
  @ApiProperty({
    description: 'ID de la commande associée',
    example: 'order-123-from-escrow'
  })
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @ApiProperty({
    description: 'ID du vendeur',
    example: '3'
  })
  @IsString()
  @IsNotEmpty()
  sellerId: string;

  @ApiProperty({
    description: 'ID de l\'acheteur',
    example: '2'
  })
  @IsString()
  @IsNotEmpty()
  buyerId: string;

  @ApiProperty({
    description: 'Poids du package en kilogrammes',
    example: 2.5,
    minimum: 0.1,
    maximum: 100
  })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Le poids doit être un nombre avec maximum 2 décimales' })
  @IsPositive({ message: 'Le poids doit être positif' })
  @Type(() => Number)
  weight: number;

  @ApiProperty({
    description: 'Hauteur du package en centimètres',
    example: 15.5,
    minimum: 1,
    maximum: 200
  })
  @IsNumber({ maxDecimalPlaces: 1 }, { message: 'La hauteur doit être un nombre avec maximum 1 décimale' })
  @IsPositive({ message: 'La hauteur doit être positive' })
  @Type(() => Number)
  height: number;

  @ApiProperty({
    description: 'Largeur du package en centimètres',
    example: 25.0,
    minimum: 1,
    maximum: 200
  })
  @IsNumber({ maxDecimalPlaces: 1 }, { message: 'La largeur doit être un nombre avec maximum 1 décimale' })
  @IsPositive({ message: 'La largeur doit être positive' })
  @Type(() => Number)
  width: number;

  @ApiProperty({
    description: 'Description optionnelle du contenu du package',
    example: 'Téléphone Samsung Galaxy avec accessoires',
    required: false
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La description ne peut pas dépasser 500 caractères' })
  description?: string;
}

// DTO pour mise à jour du statut
export class UpdatePackageStatusDto {
  @ApiProperty({
    description: 'Nouveau statut du package',
    enum: PackageStatus,
    example: PackageStatus.IN_TRANSIT
  })
  @IsEnum(PackageStatus, { message: 'Statut invalide' })
  status: PackageStatus;

  @ApiProperty({
    description: 'ID de la personne qui scanne',
    example: 'scanner-uuid-v4-string'
  })
  @IsString()
  @IsNotEmpty()
  scannerId: string;

  @ApiProperty({
    description: 'Rôle de la personne qui scanne',
    enum: ScannerRole,
    example: ScannerRole.TRANSPORTER
  })
  @IsEnum(ScannerRole, { message: 'Rôle de scanner invalide' })
  scannerRole: ScannerRole;

  @ApiProperty({
    description: 'Localisation optionnelle du scan',
    example: 'Point Relais Douala Akwa - 123 Rue de la Liberté',
    required: false
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'La localisation ne peut pas dépasser 200 caractères' })
  location?: string;
}

// DTO de réponse pour les packages
export class PackageResponseDto {
  @ApiProperty({
    description: 'ID unique du package',
    example: 'package-uuid-v4-string'
  })
  id: string;

  @ApiProperty({
    description: 'Code de tracking unique',
    example: 'LBP-20250811-ABC123'
  })
  code: string;

  @ApiProperty({
    description: 'ID de la commande associée',
    example: 'order-uuid-v4-string'
  })
  orderId: string;

  @ApiProperty({
    description: 'ID du vendeur',
    example: 'seller-uuid-v4-string'
  })
  sellerId: string;

  @ApiProperty({
    description: 'ID de l\'acheteur',
    example: 'buyer-uuid-v4-string'
  })
  buyerId: string;

  @ApiProperty({
    description: 'Statut actuel du package',
    enum: PackageStatus,
    example: PackageStatus.CREATED
  })
  status: PackageStatus;

  @ApiProperty({
    description: 'Poids en kilogrammes',
    example: 2.5
  })
  weight: number;

  @ApiProperty({
    description: 'Hauteur en centimètres',
    example: 15.5
  })
  height: number;

  @ApiProperty({
    description: 'Largeur en centimètres',
    example: 25.0
  })
  width: number;

  @ApiProperty({
    description: 'Description du contenu',
    example: 'Téléphone Samsung Galaxy avec accessoires',
    nullable: true
  })
  description: string | null;

  @ApiProperty({
    description: 'Chemin vers le QR code',
    example: 'uploads/qrcodes/qr-LBP-20250811-ABC123.png',
    nullable: true
  })
  qrCodePath: string | null;

  @ApiProperty({
    description: 'Date de création',
    example: '2025-08-11T01:30:00Z'
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Date de dernière mise à jour',
    example: '2025-08-11T02:15:00Z'
  })
  updatedAt: Date;
}

// DTO pour les événements de tracking
export class TrackingEventDto {
  @ApiProperty({
    description: 'Étape de l\'événement',
    example: 'package_created'
  })
  step: string;

  @ApiProperty({
    description: 'Statut au moment de l\'événement',
    example: 'CREATED'
  })
  status: string;

  @ApiProperty({
    description: 'Horodatage de l\'événement',
    example: '2025-08-11T01:30:00Z'
  })
  timestamp: Date;

  @ApiProperty({
    description: 'Localisation de l\'événement',
    example: 'Dépôt initial chez le vendeur',
    nullable: true
  })
  location?: string;

  @ApiProperty({
    description: 'ID de la personne qui a scanné',
    example: 'scanner-uuid-v4-string',
    nullable: true
  })
  scannerId?: string;

  @ApiProperty({
    description: 'Rôle de la personne qui a scanné',
    example: 'SELLER',
    nullable: true
  })
  scannerRole?: string;

  @ApiProperty({
    description: 'Estimation de la prochaine étape',
    example: '2025-08-11T10:00:00Z',
    nullable: true
  })
  estimatedNext?: Date;
}

// DTO de réponse pour le tracking
export class TrackingResponseDto {
  @ApiProperty({
    description: 'ID du package',
    example: 'package-uuid-v4-string'
  })
  packageId: string;

  @ApiProperty({
    description: 'Code de tracking',
    example: 'LBP-20250811-ABC123'
  })
  trackingCode: string;

  @ApiProperty({
    description: 'Statut actuel',
    enum: PackageStatus,
    example: PackageStatus.IN_TRANSIT
  })
  currentStatus: string;

  @ApiProperty({
    description: 'Localisation actuelle',
    example: 'En transit vers Yaoundé',
    nullable: true
  })
  currentLocation?: string;

  @ApiProperty({
    description: 'Date estimée de livraison',
    example: '2025-08-13T14:00:00Z',
    nullable: true
  })
  estimatedDelivery?: Date;

  @ApiProperty({
    description: 'Historique des événements de tracking',
    type: [TrackingEventDto]
  })
  events: TrackingEventDto[];

  @ApiProperty({
    description: 'Date de dernière mise à jour',
    example: '2025-08-11T02:15:00Z'
  })
  lastUpdate: Date;
}