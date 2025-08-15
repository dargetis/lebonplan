import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsOptional,
  IsEnum,
  IsUUID,
  MinLength,
  MaxLength,
  Matches
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

// Enum pour les statuts de package
export enum PackageStatus {
  CREATED = 'CREATED',
  DEPOSITED = 'DEPOSITED',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  RETURNED = 'RETURNED'
}

// DTO pour les informations de step de delivery
export class DeliveryStepInfoDto {
  @ApiProperty({
    description: 'ID unique du step',
    example: 'step-uuid-v4-string'
  })
  id: string;

  @ApiProperty({
    description: 'Type d\'acteur responsable (SELLER, BUYER, TRANSPORTER, RELAY_POINT)',
    example: 'SELLER'
  })
  handlerType: string;

  @ApiProperty({
    description: 'ID de l\'acteur responsable',
    example: 'user-uuid-v4-string'
  })
  handlerId: string;

  @ApiProperty({
    description: 'Type d\'acteur destinataire (SELLER, BUYER, TRANSPORTER, RELAY_POINT)',
    example: 'RELAY_POINT'
  })
  recipientType: string;

  @ApiProperty({
    description: 'ID de l\'acteur destinataire',
    example: 'relay-point-uuid-v4-string'
  })
  recipientId: string;

  @ApiProperty({
    description: 'Statut du step (pending, active, completed, failed, skipped)',
    example: 'pending'
  })
  status: string;

  @ApiProperty({
    description: 'Description du step',
    example: 'Dépôt initial par le vendeur'
  })
  description: string;

  @ApiPropertyOptional({
    description: 'ID du point relais si applicable',
    example: 'relay-point-uuid-v4-string',
    nullable: true
  })
  relayPointId?: string;

  @ApiProperty({
    description: 'Indique si le step est obligatoire',
    example: true
  })
  isMandatory: boolean;
}

// DTO pour les informations complètes de delivery
export class DeliveryInfoDto {
  @ApiProperty({
    description: 'ID unique de la delivery',
    example: 'delivery-uuid-v4-string'
  })
  id: string;

  @ApiProperty({
    description: 'Statut de la delivery (pending, in_progress, completed, failed, cancelled)',
    example: 'pending'
  })
  status: string;

  @ApiPropertyOptional({
    description: 'ID du transporteur principal assigné',
    example: 'transporter-uuid-v4-string',
    nullable: true
  })
  transporterId?: string;

  @ApiProperty({
    description: 'Steps de delivery ordonnés selon la LinkedList',
    type: [DeliveryStepInfoDto],
    isArray: true
  })
  steps: DeliveryStepInfoDto[];

  @ApiPropertyOptional({
    description: 'Date estimée de livraison',
    example: '2025-01-15T14:30:00Z',
    nullable: true
  })
  estimatedEnd?: string;

  @ApiProperty({
    description: 'Date de création de la delivery',
    example: '2025-01-13T10:00:00Z'
  })
  createdAt: string;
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

  @ApiPropertyOptional({
    description: 'ID du point relais final de livraison',
    example: 'uuid-v4-relay-point-id'
  })
  @IsOptional()
  @IsUUID('4', { message: 'L\'ID du point relais doit être un UUID valide' })
  finalRelayPointId?: string;

  @ApiProperty({
    description: 'Poids du package en grammes',
    example: 2500,
    minimum: 100,
    maximum: 100000
  })
  @IsNumber({}, { message: 'Le poids doit être un nombre entier' })
  @IsPositive({ message: 'Le poids doit être positif' })
  @Type(() => Number)
  weightGrams: number;

  @ApiProperty({
    description: 'Hauteur du package en centimètres',
    example: 15,
    minimum: 1,
    maximum: 200
  })
  @IsNumber({}, { message: 'La hauteur doit être un nombre entier' })
  @IsPositive({ message: 'La hauteur doit être positive' })
  @Type(() => Number)
  heightCm: number;

  @ApiProperty({
    description: 'Largeur du package en centimètres',
    example: 25,
    minimum: 1,
    maximum: 200
  })
  @IsNumber({}, { message: 'La largeur doit être un nombre entier' })
  @IsPositive({ message: 'La largeur doit être positive' })
  @Type(() => Number)
  widthCm: number;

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

// UpdatePackageStatusDto supprimé - utiliser ScanQRCodeDto pour le workflow QR code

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

  @ApiPropertyOptional({
    description: 'Informations complètes de la delivery associée automatiquement créée',
    nullable: true,
    type: () => DeliveryInfoDto
  })
  delivery?: DeliveryInfoDto;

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

  @ApiPropertyOptional({
    description: 'ID du point relais final de livraison',
    example: 'relay-point-uuid-v4-string',
    nullable: true
  })
  finalRelayPointId?: string | null;

  @ApiProperty({
    description: 'Statut actuel du package',
    enum: PackageStatus,
    example: PackageStatus.CREATED
  })
  status: PackageStatus;

  @ApiProperty({
    description: 'Poids en grammes',
    example: 2500
  })
  weightGrams: number;

  @ApiProperty({
    description: 'Hauteur en centimètres',
    example: 15
  })
  heightCm: number;

  @ApiProperty({
    description: 'Largeur en centimètres',
    example: 25
  })
  widthCm: number;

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

export class InitiateDeliveryDto {
  @ApiProperty({
    description: 'ID du point relais initial choisi par le vendeur',
    example: 'uuid-v4-initial-relay-point-id'
  })
  @IsString()
  @IsNotEmpty()
  initialRelayPointId: string;

  // TODO: Une fois la communication avec announces-service implémentée,
  // ces champs deviendront optionnels car les dimensions seront récupérées automatiquement
  @ApiProperty({
    description: 'Poids réel du package en grammes (requis car dimensions manquantes dans announces)',
    example: 2500,
    minimum: 50,
    maximum: 100000
  })
  @IsNumber({}, { message: 'Le poids doit être un nombre entier' })
  @IsPositive({ message: 'Le poids doit être positif' })
  @Type(() => Number)
  weightGrams: number;

  @ApiProperty({
    description: 'Hauteur réelle du package en cm (requis car dimensions manquantes dans announces)',
    example: 15,
    minimum: 1,
    maximum: 200
  })
  @IsNumber({}, { message: 'La hauteur doit être un nombre entier' })
  @IsPositive({ message: 'La hauteur doit être positive' })
  @Type(() => Number)
  heightCm: number;

  @ApiProperty({
    description: 'Largeur réelle du package en cm (requis car dimensions manquantes dans announces)',
    example: 25,
    minimum: 1,
    maximum: 200
  })
  @IsNumber({}, { message: 'La largeur doit être un nombre entier' })
  @IsPositive({ message: 'La largeur doit être positive' })
  @Type(() => Number)
  widthCm: number;

  @ApiPropertyOptional({
    description: 'Instructions spéciales pour la livraison',
    example: 'Fragile - manipuler avec précaution'
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  specialInstructions?: string;
}