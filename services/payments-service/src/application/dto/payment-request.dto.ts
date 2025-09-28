import { IsNotEmpty, IsString, IsNumber, IsPositive, Min, Max, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';

export class CreatePaymentRequestDto {
  @ApiProperty({ 
    description: 'ID de l\'utilisateur',
    example: 'user_123' 
  })
  @IsNotEmpty()
  @IsString()
  userId: string;

  @ApiProperty({ 
    description: 'ID de la commande',
    example: 'order_456' 
  })
  @IsNotEmpty()
  @IsString()
  orderId: string;

  @ApiProperty({ 
    description: 'Montant en centimes XAF (100 XAF = 10000 centimes)',
    example: 50000,
    minimum: 10000,
    maximum: 100000000
  })
  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  @Min(10000) // 100 XAF minimum
  @Max(100000000) // 1,000,000 XAF maximum
  amount: number;

  @ApiProperty({ 
    description: 'Numéro de téléphone camerounais (9 chiffres)',
    example: '655123456' 
  })
  @IsNotEmpty()
  @IsString()
  phoneNumber: string;

  @ApiPropertyOptional({ 
    description: 'Méthode de paiement liée au numéro (optionnel, sinon détection automatique basée sur le préfixe qui peut se tromper)',
    example: 'orange_money',
    enum: PaymentMethod
  })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;
}

export class PaymentRequestResponseDto {
  @ApiProperty({ 
    description: 'ID unique de la demande de paiement',
    example: 'payment_789' 
  })
  paymentId: string;

  @ApiProperty({ 
    description: 'URL de paiement à présenter à l\'utilisateur',
    example: 'https://ynote.cm/pay/abc123' 
  })
  paymentUrl: string;

  @ApiProperty({ 
    description: 'Opérateur de paiement détecté',
    example: 'orange_payment',
    enum: ['orange_payment', 'mtn_payment']
  })
  operator: string;

  @ApiProperty({ 
    description: 'Date d\'expiration de la demande',
    example: '2024-12-31T23:59:59.000Z' 
  })
  expiresAt: string;
}