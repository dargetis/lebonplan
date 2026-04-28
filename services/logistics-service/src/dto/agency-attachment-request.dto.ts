import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export enum AgencyAttachmentActorTypeDto {
  TRANSPORTER = 'TRANSPORTER',
  RELAY_POINT = 'RELAY_POINT',
}

export enum AgencyAttachmentRequestStatusDto {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export class CreateAgencyAttachmentRequestDto {
  @ApiProperty({ enum: AgencyAttachmentActorTypeDto })
  @IsEnum(AgencyAttachmentActorTypeDto)
  actorType!: AgencyAttachmentActorTypeDto;

  @ApiProperty({ description: "ID de l'acteur à rattacher" })
  @IsUUID()
  actorId!: string;

  @ApiProperty({ description: "Code d'invitation de l'agence cible" })
  @IsString()
  @MinLength(4)
  @MaxLength(32)
  code!: string;
}

export class ListAgencyAttachmentRequestsDto {
  @ApiPropertyOptional({ enum: AgencyAttachmentActorTypeDto })
  @IsOptional()
  @IsEnum(AgencyAttachmentActorTypeDto)
  actorType?: AgencyAttachmentActorTypeDto;

  @ApiPropertyOptional({ enum: AgencyAttachmentRequestStatusDto })
  @IsOptional()
  @IsEnum(AgencyAttachmentRequestStatusDto)
  status?: AgencyAttachmentRequestStatusDto;

  @ApiPropertyOptional({ description: "ID de l'acteur à filtrer" })
  @IsOptional()
  @IsUUID()
  actorId?: string;
}

export class ReviewAgencyAttachmentRequestDto {
  @ApiPropertyOptional({ description: 'Motif de rejet optionnel' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class AgencyAttachmentRequestResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  agencyId!: string;

  @ApiProperty()
  agencyName!: string;

  @ApiProperty({ enum: AgencyAttachmentActorTypeDto })
  actorType!: AgencyAttachmentActorTypeDto;

  @ApiProperty()
  actorId!: string;

  @ApiProperty()
  actorName!: string;

  @ApiProperty()
  requesterUserId!: string;

  @ApiProperty()
  submittedCode!: string;

  @ApiProperty({ enum: AgencyAttachmentRequestStatusDto })
  status!: AgencyAttachmentRequestStatusDto;

  @ApiPropertyOptional()
  rejectionReason?: string | null;

  @ApiPropertyOptional()
  reviewedByUserId?: string | null;

  @ApiPropertyOptional()
  reviewedAt?: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class AgencyInvitationCodeResponseDto {
  @ApiProperty()
  agencyId!: string;

  @ApiProperty()
  agencyName!: string;

  @ApiPropertyOptional({ nullable: true })
  invitationCode!: string | null;
}
