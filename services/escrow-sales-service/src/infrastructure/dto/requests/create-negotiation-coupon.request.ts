import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsNotEmpty, Min, Max } from 'class-validator';

export class CreateNegotiationCouponRequest {
    @ApiProperty({
        description: 'ID of the negotiation',
        example: 'nego_123',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    negotiationId: string;

    @ApiProperty({
        description: 'ID of the seller creating the coupon',
        example: 'user_456',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    sellerId: string;

    @ApiProperty({
        description: 'Final price after discount in FCFA cents',
        example: 12000000,
        minimum: 1,
        maximum: 999999999
    })
    @IsInt()
    @Min(1)
    @Max(999999999)
    finalPrice: number;
}