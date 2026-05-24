import { ApiProperty } from '@nestjs/swagger';

export class CreateOrderFromCartResponse {
    @ApiProperty({
        description: 'Order ID',
        example: 'order_123'
    })
    orderId: string;

    @ApiProperty({
        description: 'Buyer ID',
        example: 'buyer_456'
    })
    buyerId: string;

    @ApiProperty({
        description: 'Fulfillment mode selected for the order',
        example: 'MANUAL',
        enum: ['MANUAL', 'LOGISTICS']
    })
    fulfillmentMode: 'MANUAL' | 'LOGISTICS';

    @ApiProperty({
        description: 'Total amount in FCFA cents',
        example: 250000
    })
    totalAmount: number;

    @ApiProperty({
        description: 'Total amount in FCFA',
        example: 2500
    })
    totalAmountInFCFA: number;

    @ApiProperty({
        description: 'Total number of items',
        example: 3
    })
    totalItems: number;

    @ApiProperty({
        description: 'Unique seller IDs',
        example: ['seller_789', 'seller_012'],
        type: [String]
    })
    uniqueSellers: string[];

    @ApiProperty({
        description: 'Number of items per seller',
        example: { 'seller_789': 2, 'seller_012': 1 }
    })
    sellerItemsCount: Record<string, number>;

    @ApiProperty({
        description: 'Order status',
        example: 'PENDING'
    })
    status: string;

    @ApiProperty({
        description: 'Success message',
        example: 'Order created successfully with 3 items from 2 seller(s)'
    })
    message: string;
}
