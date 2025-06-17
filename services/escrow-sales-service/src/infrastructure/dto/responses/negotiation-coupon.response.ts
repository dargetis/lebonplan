import { ApiProperty } from '@nestjs/swagger';

export class CreateNegotiationCouponResponse {
    @ApiProperty({
        description: 'Coupon ID',
        example: 'coupon_123'
    })
    couponId: string;

    @ApiProperty({
        description: 'Coupon code',
        example: 'ABC123XY'
    })
    code: string;

    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_123'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Final price in FCFA cents',
        example: 12000000
    })
    finalPrice: number;

    @ApiProperty({
        description: 'Final price in FCFA',
        example: 120000
    })
    finalPriceInFCFA: number;

    @ApiProperty({
        description: 'Discount amount in FCFA cents',
        example: 3000000
    })
    discountAmount: number;

    @ApiProperty({
        description: 'Discount amount in FCFA',
        example: 30000
    })
    discountAmountInFCFA: number;

    @ApiProperty({
        description: 'Discount percentage',
        example: 20
    })
    discountPercentage: number;

    @ApiProperty({
        description: 'Coupon expiration date',
        example: '2025-01-01T11:00:00.000Z'
    })
    expiresAt: Date;

    @ApiProperty({
        description: 'Success message',
        example: 'Coupon created successfully. 20% discount - Code: ABC123XY'
    })
    message: string;
}

export class NegotiationCouponResponse {
    @ApiProperty({
        description: 'Coupon ID',
        example: 'coupon_123'
    })
    couponId: string;

    @ApiProperty({
        description: 'Coupon code',
        example: 'ABC123XY'
    })
    code: string;

    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_123'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Seller ID (coupon creator)',
        example: 'user_456'
    })
    sellerId: string;

    @ApiProperty({
        description: 'Buyer ID (coupon recipient)',
        example: 'user_789'
    })
    buyerId: string;

    @ApiProperty({
        description: 'Announce ID',
        example: 'announce_123'
    })
    announceId: string;

    @ApiProperty({
        description: 'Original price before discount in FCFA cents',
        example: 15000000
    })
    originalPrice: number;

    @ApiProperty({
        description: 'Original price before discount in FCFA',
        example: 150000
    })
    originalPriceInFCFA: number;

    @ApiProperty({
        description: 'Final price after discount in FCFA cents',
        example: 12000000
    })
    finalPrice: number;

    @ApiProperty({
        description: 'Final price after discount in FCFA',
        example: 120000
    })
    finalPriceInFCFA: number;

    @ApiProperty({
        description: 'Discount amount in FCFA cents',
        example: 3000000
    })
    discountAmount: number;

    @ApiProperty({
        description: 'Discount amount in FCFA',
        example: 30000
    })
    discountAmountInFCFA: number;

    @ApiProperty({
        description: 'Discount percentage',
        example: 20
    })
    discountPercentage: number;

    @ApiProperty({
        description: 'Coupon expiration date',
        example: '2025-01-01T11:00:00.000Z'
    })
    expiresAt: Date;

    @ApiProperty({
        description: 'Coupon status',
        example: 'ACTIVE'
    })
    status: string;

    @ApiProperty({
        description: 'Whether coupon is active',
        example: true
    })
    isActive: boolean;

    @ApiProperty({
        description: 'Whether coupon is expired',
        example: false
    })
    isExpired: boolean;

    @ApiProperty({
        description: 'Whether coupon can be used by requesting user',
        example: true
    })
    canBeUsed: boolean;

    @ApiProperty({
        description: 'Coupon creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;

    @ApiProperty({
        description: 'Coupon last update date',
        example: '2025-01-01T10:30:00.000Z'
    })
    updatedAt: Date;
}