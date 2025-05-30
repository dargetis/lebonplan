import { ApiProperty } from '@nestjs/swagger';

export class CartItemResponse {
    @ApiProperty({
        description: 'Cart item ID',
        example: 'item_123'
    })
    id: string;

    @ApiProperty({
        description: 'Announce ID',
        example: 'announce_456'
    })
    announceId: string;

    @ApiProperty({
        description: 'Title of the announce',
        example: 'iPhone 13 Pro Max 256GB'
    })
    announceTitle: string;

    @ApiProperty({
        description: 'Seller ID',
        example: 'seller_789'
    })
    sellerId: string;

    @ApiProperty({
        description: 'Seller name (optional)',
        example: 'Jean Dupont',
        required: false
    })
    sellerName?: string;

    @ApiProperty({
        description: 'Quantity in cart',
        example: 2
    })
    quantity: number;

    @ApiProperty({
        description: 'Unit price in FCFA cents',
        example: 50000000
    })
    unitPrice: number;

    @ApiProperty({
        description: 'Unit price in FCFA',
        example: 500000
    })
    unitPriceInFCFA: number;

    @ApiProperty({
        description: 'Total price in FCFA cents',
        example: 100000000
    })
    totalPrice: number;

    @ApiProperty({
        description: 'Total price in FCFA',
        example: 1000000
    })
    totalPriceInFCFA: number;

    @ApiProperty({
        description: 'Coupon ID if applied',
        example: 'coupon_123',
        nullable: true
    })
    couponId: string | null;

    @ApiProperty({
        description: 'Whether item has a coupon applied',
        example: true
    })
    hasCoupon: boolean;

    @ApiProperty({
        description: 'Discount percentage if coupon applied',
        example: 15,
        required: false
    })
    discountPercentage?: number;

    @ApiProperty({
        description: 'Original price before discount',
        example: 60000000,
        required: false
    })
    originalPrice?: number;

    @ApiProperty({
        description: 'Item creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;

    @ApiProperty({
        description: 'Item last update date',
        example: '2025-01-01T10:30:00.000Z'
    })
    updatedAt: Date;
}

export class GetCartResponse {
    @ApiProperty({
        description: 'Cart ID',
        example: 'cart_123'
    })
    cartId: string;

    @ApiProperty({
        description: 'Buyer ID',
        example: 'user_456'
    })
    buyerId: string;

    @ApiProperty({
        description: 'Items in the cart',
        type: [CartItemResponse]
    })
    items: CartItemResponse[];

    @ApiProperty({
        description: 'Total number of items',
        example: 3
    })
    totalItems: number;

    @ApiProperty({
        description: 'Total amount in FCFA cents',
        example: 150000000
    })
    totalAmount: number;

    @ApiProperty({
        description: 'Total amount in FCFA',
        example: 1500000
    })
    totalAmountInFCFA: number;

    @ApiProperty({
        description: 'Whether cart is empty',
        example: false
    })
    isEmpty: boolean;

    @ApiProperty({
        description: 'Whether cart can be converted to order',
        example: true
    })
    canBeConvertedToOrder: boolean;

    @ApiProperty({
        description: 'Cart creation date',
        example: '2025-01-01T09:00:00.000Z'
    })
    createdAt: Date;

    @ApiProperty({
        description: 'Cart last update date',
        example: '2025-01-01T10:30:00.000Z'
    })
    updatedAt: Date;
}

export class AddToCartResponse {
    @ApiProperty({
        description: 'Cart ID',
        example: 'cart_123'
    })
    cartId: string;

    @ApiProperty({
        description: 'Added item ID',
        example: 'item_456'
    })
    itemId: string;

    @ApiProperty({
        description: 'Total items in cart after addition',
        example: 4
    })
    totalItems: number;

    @ApiProperty({
        description: 'Total amount in FCFA cents after addition',
        example: 200000000
    })
    totalAmount: number;

    @ApiProperty({
        description: 'Success or discount message',
        example: 'Item added to cart with 15% discount'
    })
    message: string;
}

export class ApiErrorResponse {
    @ApiProperty({
        description: 'HTTP status code',
        example: 400
    })
    statusCode: number;

    @ApiProperty({
        description: 'Error message',
        example: 'Announce not found'
    })
    message: string;

    @ApiProperty({
        description: 'Error details',
        example: 'ANNOUNCE_NOT_FOUND'
    })
    error: string;

    @ApiProperty({
        description: 'Request timestamp',
        example: '2025-01-01T10:00:00.000Z'
    })
    timestamp: string;

    @ApiProperty({
        description: 'Request path',
        example: '/api/v1/carts/add'
    })
    path: string;
}