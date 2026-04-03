import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Length, MaxLength, Min } from 'class-validator';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { OWNER_TYPES } from '../../domain/enums/owner-type.enum';

export class CreateCashoutRequestDto {
  @ApiProperty({
    description: 'Montant demandé pour le retrait en centimes XAF',
    example: 10000,
    minimum: 100,
  })
  @Type(() => Number)
  @IsInt()
  @Min(100)
  amount: number;

  @ApiProperty({
    description: 'Numéro de téléphone camerounais du bénéficiaire',
    example: '655123456',
  })
  @IsString()
  @Length(9, 15)
  phoneNumber: string;

  @ApiPropertyOptional({
    description: 'Méthode de cashout. Si absente, détection via le numéro.',
    enum: PaymentMethod,
    example: PaymentMethod.ORANGE_MONEY,
  })
  @IsOptional()
  @IsEnum(PaymentMethod)
  cashoutMethod?: PaymentMethod;

  @ApiPropertyOptional({
    description: 'Libellé libre affiché dans l’historique',
    example: 'Retrait hebdomadaire vendeur',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

export class WalletSummaryDto {
  @ApiProperty({ enum: OWNER_TYPES })
  ownerType: string;

  @ApiProperty()
  ownerId: string;

  @ApiProperty({ example: 'XAF' })
  currency: string;

  @ApiProperty({ example: 12000 })
  availableBalance: number;

  @ApiProperty({ example: 13000 })
  pendingBalance: number;

  @ApiProperty()
  updatedAt: Date;
}

export class CashoutResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  reference: string;

  @ApiProperty({ enum: PaymentMethod })
  cashoutMethod: PaymentMethod;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  feeAmount: number;

  @ApiProperty()
  totalDebitAmount: number;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ type: WalletSummaryDto })
  wallet: WalletSummaryDto;
}
