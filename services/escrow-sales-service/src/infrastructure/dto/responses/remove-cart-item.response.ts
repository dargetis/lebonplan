import { ApiProperty } from '@nestjs/swagger';

export class RemoveCartItemResponse {
    @ApiProperty({
        description: 'Cart ID',
        example: 'cart_123'
    })
    cartId: string;

    @ApiProperty({
        description: 'ID of the removed item',
        example: 'item_456'
    })
    removedItemId: string;

    @ApiProperty({
        description: 'Announce ID of the removed item',
        example: 'announce_789'
    })
    announceId: string;

    @ApiProperty({
        description: 'Total items remaining in cart',
        example: 2
    })
    totalItems: number;

    @ApiProperty({
        description: 'Total amount in FCFA cents after removal',
        example: 50000000
    })
    totalAmount: number;

    @ApiProperty({
        description: 'Success message',
        example: 'Item removed from cart successfully'
    })
    message: string;
}