import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Length, Matches, Min } from 'class-validator';

export class StartPaymentRequestDto {
    @ApiPropertyOptional({
        description: 'Phone number to use for payment initiation. Defaults to the order buyer phone when omitted.',
        example: '+237690123456',
        minLength: 10,
        maxLength: 15,
    })
    @IsOptional()
    @IsString()
    @Length(10, 15)
    @Matches(/^\+?[1-9]\d{1,14}$/, {
        message: 'Phone number must be a valid international format',
    })
    paymentPhone?: string;

    @ApiPropertyOptional({
        description: 'Explicit payment method. When omitted, operator auto-detection is used.',
        enum: ['orange_money', 'mtn_momo'],
        example: 'orange_money',
    })
    @IsOptional()
    @IsIn(['orange_money', 'mtn_momo'])
    paymentMethod?: 'orange_money' | 'mtn_momo';

    @ApiPropertyOptional({
        description: 'Amount (in centimes FCFA) to apply from the buyer wallet balance. When it covers the full order total, no Mobile Money payment is required.',
        example: 100000,
        minimum: 0,
    })
    @IsOptional()
    @IsInt()
    @Min(0)
    walletAmountToApplyInCents?: number;
}
