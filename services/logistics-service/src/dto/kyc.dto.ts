import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum KycStatusDto {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  EXEMPT = 'exempt',
}

export enum KycDocumentTypeDto {
  IDENTITY_FRONT = 'IDENTITY_FRONT',
  IDENTITY_BACK = 'IDENTITY_BACK',
  SELFIE = 'SELFIE',
  DRIVING_LICENSE = 'DRIVING_LICENSE',
  VEHICLE_PHOTO = 'VEHICLE_PHOTO',
  SHOP_FRONT_PHOTO = 'SHOP_FRONT_PHOTO',
  SHOP_INTERIOR_PHOTO = 'SHOP_INTERIOR_PHOTO',
  SIGNED_CONTRACT = 'SIGNED_CONTRACT',
}

export enum KycDocumentReviewStatusDto {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export class UploadKycDocumentDto {
  @ApiProperty({ enum: KycDocumentTypeDto })
  @IsEnum(KycDocumentTypeDto)
  documentType: KycDocumentTypeDto;
}

export class ReviewKycDocumentDto {
  @ApiProperty({ enum: KycDocumentReviewStatusDto })
  @IsEnum(KycDocumentReviewStatusDto)
  status: KycDocumentReviewStatusDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class RejectActorKycDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class KycDocumentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: KycDocumentTypeDto })
  documentType: KycDocumentTypeDto;

  @ApiProperty()
  originalFilename: string;

  @ApiProperty()
  mimeType: string;

  @ApiProperty({ enum: KycDocumentReviewStatusDto })
  status: KycDocumentReviewStatusDto;

  @ApiPropertyOptional()
  rejectionReason?: string | null;

  @ApiProperty()
  storageRef: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
