import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsIn,
  IsUUID,
  MaxLength,
  Min,
  Max
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

// Statut technique de synthèse du package.
// La progression métier fine reste portée par les delivery steps.
export enum PackageStatus {
  CREATED = 'CREATED',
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

  @ApiProperty({
    description: 'Montant porté par ce step en FCFA',
    example: 1500
  })
  priceFcfa: number;

  @ApiProperty({
    description: 'Acteur qui supporte ce coût',
    example: 'SELLER'
  })
  paidBy: string;

  @ApiProperty({
    description: 'Révisions pricing figées sur ce step',
    example: [{ family: 'TRANSPORTER_PRICING', revisionId: 'uuid-r1', revision: 3 }]
  })
  pricingRefs: Array<Record<string, unknown>>;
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
    description: 'Poids du package en grammes (limite alignée schéma DB: integer)',
    example: 2500,
    minimum: 1,
    maximum: 100_000_000
  })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100_000_000)
  weightGrams: number;

  @ApiProperty({
    description: 'Hauteur du package en centimètres (limite alignée schéma DB: integer)',
    example: 15,
    minimum: 1,
    maximum: 50_000
  })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50_000)
  heightCm: number;

  @ApiProperty({
    description: 'Largeur du package en centimètres (limite alignée schéma DB: integer)',
    example: 25,
    minimum: 1,
    maximum: 50_000
  })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50_000)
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

// DTO pour le scan de QR code (contenu chiffré uniquement)
export class ScanQRCodeDto {
  @ApiProperty({
    description: 'Contenu du QR code scanné (chiffré)',
    example: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...'
  })
  @IsString()
  @IsNotEmpty()
  qrCode: string;

  @ApiPropertyOptional({
    description: 'Localisation où le scan a eu lieu',
    example: 'Point Relais République - Yaoundé'
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;
}

// DTO pour la prise en charge par saisie manuelle du code de tracking (normalisation LBP côté frontend uniquement)
export class ManualScanDto {
  @ApiProperty({
    description: 'Code de tracking (format attendu: LBP-..., normalisation côté frontend)',
    example: 'LBP-20250816-PAK001'
  })
  @IsString()
  @IsNotEmpty()
  trackingCode: string;

  @ApiPropertyOptional({
    description: 'Localisation où la prise en charge a eu lieu',
    example: 'Saisie manuelle - Point Relais République'
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;
}

// DTO de réponse pour le scan de QR code
export class ScanQRCodeResponseDto {
  @ApiProperty({
    description: 'Succès de l\'opération',
    example: true
  })
  success: boolean;

  @ApiProperty({
    description: 'ID du package scanné',
    example: '789a9f97-f346-42c2-b8cf-b2691929008a'
  })
  packageId: string;

  @ApiProperty({
    description: 'Code de tracking du package',
    example: 'LBP-20250816-PAK001'
  })
  trackingCode: string;

  @ApiProperty({
    description: 'Étape courante qui vient d\'être complétée',
    example: {
      id: 'step-456b7890-d234-4567-a890-123456789012',
      description: 'Dépôt vendeur → Point relais République',
      status: 'completed'
    }
  })
  currentStep: {
    id: string;
    description: string;
    status: string;
  };

  @ApiPropertyOptional({
    description: 'Prochaine étape dans le workflow (absent si livraison terminée)',
    example: {
      id: 'step-789c0123-e456-4567-b901-234567890123',
      description: 'Transport Point relais République → Point relais Yaoundé',
      handlerType: 'TRANSPORTER',
      recipientType: 'RELAY_POINT'
    },
    nullable: true
  })
  nextStep?: {
    id: string;
    description: string;
    handlerType: string;
    recipientType: string;
  };

  @ApiProperty({
    description: 'Message informatif sur l\'état de la livraison',
    example: 'Étape "Dépôt vendeur → Point relais République" complétée. Prochaine étape: "Transport Point relais République → Point relais Yaoundé"'
  })
  message: string;
}

// DTO de réponse pour l'initiation de livraison
export class InitiateDeliveryResponseDto {
  @ApiProperty({
    description: 'Succès de l\'opération',
    example: true
  })
  success: boolean;

  @ApiProperty({
    description: 'ID du package',
    example: '789a9f97-f346-42c2-b8cf-b2691929008a'
  })
  packageId: string;

  @ApiProperty({
    description: 'ID de la delivery créée',
    example: 'delivery-123e4567-e89b-12d3-a456-426614174000'
  })
  deliveryId: string;

  @ApiProperty({
    description: 'Code de tracking du package',
    example: 'LBP-20250816-PAK001'
  })
  trackingCode: string;

  @ApiProperty({
    description: 'Étape initiale créée',
    example: {
      id: 'step-456b7890-d234-4567-a890-123456789012',
      description: 'Dépôt vendeur → Point relais République',
      status: 'active'
    }
  })
  initialStep: {
    id: string;
    description: string;
    status: string;
  };

  @ApiProperty({
    description: 'URL pour télécharger le QR code',
    example: '/api/packages/LBP-20250816-PAK001/qrcode'
  })
  qrCodeUrl: string;

  @ApiProperty({
    description: 'Message informatif',
    example: 'Livraison initiée avec succès. Téléchargez le QR code et déposez le colis au point relais République.'
  })
  message: string;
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
    description: 'Statut minimal du package',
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
    description: 'Statut de suivi dérivé des delivery steps',
    example: 'SELLER_HANDOFF_IN_PROGRESS'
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
}

export class ChangeInitialRelayPointDto {
  @ApiProperty({
    description: 'ID du nouveau point relais initial choisi par le vendeur',
    example: 'uuid-v4-initial-relay-point-id'
  })
  @IsString()
  @IsNotEmpty()
  newInitialRelayPointId: string;

  @ApiProperty({
    description: 'Mode de l’opération: simulation ou persistance',
    example: 'preview',
    enum: ['preview', 'confirm']
  })
  @IsString()
  @IsIn(['preview', 'confirm'])
  mode: 'preview' | 'confirm';
}

export class ChangeInitialRelayPointResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'preview' })
  mode: 'preview' | 'confirm';

  @ApiProperty({ example: 'package-uuid-v4' })
  packageId: string;

  @ApiProperty({ example: 'delivery-uuid-v4' })
  deliveryId: string;

  @ApiProperty({ example: 'relay-old' })
  originalInitialRelayPointId: string;

  @ApiProperty({ example: 'relay-new' })
  selectedInitialRelayPointId: string;

  @ApiProperty({ example: 0 })
  previousSellerPriceFcfa: number;

  @ApiProperty({ example: 1500 })
  sellerPriceFcfa: number;

  @ApiProperty({ example: 1500 })
  additionalSellerCostFcfa: number;

  @ApiProperty({ type: [DeliveryStepInfoDto] })
  steps: DeliveryStepInfoDto[];

  @ApiProperty({
    example: 'Le changement ajoute un transfert intra-ville payé par le vendeur.'
  })
  message: string;
}
