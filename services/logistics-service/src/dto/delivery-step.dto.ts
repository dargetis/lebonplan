import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsDateString,
  ValidateIf
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum StepType {
  INTERMEDIATE = 'INTERMEDIATE',
  MANDATORY = 'MANDATORY'
}

export enum HandlerType {
  SELLER = 'SELLER',
  BUYER = 'BUYER',
  TRANSPORTER = 'TRANSPORTER',
  RELAY_POINT = 'RELAY_POINT'
}

// DTO pour ajouter une étape intermédiaire
export class AddStepDto {
  @ApiProperty({
    description: 'Type d\'étape - toujours INTERMEDIATE pour les ajouts dynamiques',
    enum: StepType,
    example: StepType.INTERMEDIATE
  })
  @IsEnum(StepType)
  type: StepType;

  @ApiPropertyOptional({
    description: 'ID du point relais pour cette étape (optionnel)',
    example: 'relay-point-uuid-v4'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  relayPointId?: string;

  @ApiPropertyOptional({
    description: 'Localisation personnalisée si pas de point relais',
    example: 'Entrepôt logistique Douala Nord'
  })
  @IsOptional()
  @IsString()
  customLocation?: string;

  @ApiPropertyOptional({
    description: 'Description de l\'étape',
    example: 'Transbordement pour acheminement vers Yaoundé'
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Date et heure d\'arrivée estimée (optionnelle)',
    example: '2025-08-15T14:30:00Z'
  })
  @IsOptional()
  @IsDateString()
  estimatedArrival?: string;

  @ApiPropertyOptional({
    description: 'ID de l\'étape précédente (pour insertion spécifique)',
    example: 'step-uuid-v4'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  insertAfterStepId?: string;

  // Handler (optionnel pour TRANSPORTER/RELAY_POINT, obligatoire pour admin)
  @ApiPropertyOptional({
    description: 'Type d\'acteur responsable (optionnel pour TRANSPORTER/RELAY_POINT, obligatoire pour admin)',
    enum: HandlerType,
    example: HandlerType.TRANSPORTER
  })
  @IsOptional()
  @IsEnum(HandlerType)
  handlerType?: HandlerType;

  @ApiPropertyOptional({
    description: 'ID de l\'acteur responsable (optionnel pour TRANSPORTER/RELAY_POINT, obligatoire pour admin)',
    example: 'transporter-uuid-v4'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  handlerId?: string;

  // Recipient (toujours obligatoire - impossible à déduire)
  @ApiProperty({
    description: 'Type d\'acteur destinataire (OBLIGATOIRE - ne peut pas être déduit)',
    enum: HandlerType,
    example: HandlerType.RELAY_POINT
  })
  @IsEnum(HandlerType)
  recipientType: HandlerType;

  @ApiProperty({
    description: 'ID de l\'acteur destinataire (OBLIGATOIRE)',
    example: 'relay-point-uuid-v4'
  })
  @IsString()
  @IsNotEmpty()
  recipientId: string;
}

// DTO pour modifier une étape existante
export class UpdateStepDto {
  @ApiPropertyOptional({
    description: 'Nouvelle description de l\'étape',
    example: 'Point de passage modifié - Entrepôt Yaoundé Centre'
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Nouvelle localisation personnalisée',
    example: 'Entrepôt logistique Yaoundé Centre'
  })
  @IsOptional()
  @IsString()
  customLocation?: string;

  @ApiPropertyOptional({
    description: 'Nouveau point relais pour cette étape',
    example: 'new-relay-point-uuid-v4'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  relayPointId?: string;

  @ApiPropertyOptional({
    description: 'Nouvelle date d\'arrivée estimée',
    example: '2025-08-15T16:00:00Z'
  })
  @IsOptional()
  @IsDateString()
  estimatedArrival?: string;
}

// DTO de réponse pour une étape
export class DeliveryStepResponseDto {
  @ApiProperty({
    description: 'ID unique de l\'étape',
    example: 'step-uuid-v4'
  })
  id: string;

  @ApiProperty({
    description: 'ID de la delivery',
    example: 'delivery-uuid-v4'
  })
  deliveryId: string;

  @ApiProperty({
    description: 'Type d\'acteur responsable',
    enum: HandlerType,
    example: HandlerType.TRANSPORTER
  })
  handlerType: HandlerType;

  @ApiProperty({
    description: 'ID de l\'acteur responsable',
    example: 'user-uuid-v4'
  })
  handlerId: string;

  @ApiProperty({
    description: 'Type d\'acteur destinataire',
    enum: HandlerType,
    example: HandlerType.RELAY_POINT
  })
  recipientType: HandlerType;

  @ApiProperty({
    description: 'ID de l\'acteur destinataire',
    example: 'relay-point-uuid-v4'
  })
  recipientId: string;

  @ApiPropertyOptional({
    description: 'Description de l\'étape',
    example: 'Transbordement pour acheminement vers Yaoundé'
  })
  description?: string | null;

  @ApiProperty({
    description: 'Statut actuel de l\'étape',
    enum: ['pending', 'active', 'completed', 'failed'],
    example: 'pending'
  })
  status: string;

  @ApiProperty({
    description: 'Indique si l\'étape est obligatoire',
    example: false
  })
  isMandatory: boolean;

  @ApiPropertyOptional({
    description: 'ID du point relais associé',
    example: 'relay-point-uuid-v4'
  })
  relayPointId?: string | null;

  @ApiPropertyOptional({
    description: 'Localisation personnalisée',
    example: 'Entrepôt logistique Douala Nord'
  })
  customLocation?: string | null;

  @ApiPropertyOptional({
    description: 'Date de début de l\'étape',
    example: '2025-08-15T14:30:00Z'
  })
  startedAt?: Date | null;

  @ApiPropertyOptional({
    description: 'Date de fin de l\'étape',
    example: '2025-08-15T15:45:00Z'
  })
  completedAt?: Date | null;

  @ApiPropertyOptional({
    description: 'Date d\'arrivée estimée',
    example: '2025-08-15T14:30:00Z'
  })
  estimatedArrival?: Date;

  @ApiProperty({
    description: 'Position dans la séquence',
    example: 3
  })
  position: number;
}

// DTO de réponse pour la route complète
export class DeliveryRouteResponseDto {
  @ApiProperty({
    description: 'ID de la delivery',
    example: 'delivery-uuid-v4'
  })
  deliveryId: string;

  @ApiProperty({
    description: 'ID du package',
    example: 'package-uuid-v4'
  })
  packageId: string;

  @ApiProperty({
    description: 'Code de tracking',
    example: 'LBP-20250815-ABC123'
  })
  trackingCode: string;

  @ApiProperty({
    description: 'Statut global de la delivery',
    enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
    example: 'in_progress'
  })
  status: string;

  @ApiProperty({
    description: 'Liste ordonnée des étapes',
    type: [DeliveryStepResponseDto]
  })
  steps: DeliveryStepResponseDto[];

  @ApiProperty({
    description: 'Nombre total d\'étapes',
    example: 4
  })
  totalSteps: number;

  @ApiProperty({
    description: 'Nombre d\'étapes complétées',
    example: 2
  })
  completedSteps: number;

  @ApiProperty({
    description: 'Pourcentage de progression',
    example: 50
  })
  progressPercentage: number;

  @ApiPropertyOptional({
    description: 'Étape courante',
    type: DeliveryStepResponseDto
  })
  currentStep?: DeliveryStepResponseDto;

  @ApiPropertyOptional({
    description: 'Prochaine étape',
    type: DeliveryStepResponseDto
  })
  nextStep?: DeliveryStepResponseDto;

  @ApiPropertyOptional({
    description: 'Date estimée de livraison finale',
    example: '2025-08-16T18:00:00Z'
  })
  estimatedDelivery?: Date;
}
