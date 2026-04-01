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
        description: 'Coupon version number',
        example: 1
    })
    version: number;

    @ApiProperty({
        description: 'Whether this was an update of existing coupon',
        example: false
    })
    isUpdate: boolean;

    @ApiProperty({
        description: 'Success message',
        example: 'New coupon created successfully. 20% discount - Code: ABC123XY'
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
        description: 'Current coupon version',
        example: 2
    })
    version: number;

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

export class UpdateNegotiationCouponResponse {
    @ApiProperty({
        description: 'Coupon ID',
        example: 'coupon_123'
    })
    couponId: string;

    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_123'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_123'
    })
    conversationId: string;

    @ApiProperty({
        description: 'Coupon code',
        example: 'NEGO-ABC123XY'
    })
    code: string;

    @ApiProperty({
        description: 'Updated final price in FCFA cents',
        example: 12000000
    })
    finalPrice: number;

    @ApiProperty({
        description: 'Updated final price in FCFA',
        example: 120000
    })
    finalPriceInFCFA: number;

    @ApiProperty({
        description: 'Updated expiration date',
        example: '2025-12-31T23:59:59.000Z'
    })
    expiresAt: Date;

    @ApiProperty({
        description: 'New version number after update',
        example: 2
    })
    version: number;

    @ApiProperty({
        description: 'ID of the system message documenting this update',
        example: 'msg_789'
    })
    updateMessageId: string;

    @ApiProperty({
        description: 'Success message',
        example: 'Coupon updated successfully'
    })
    message: string;
}
