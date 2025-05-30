import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, Min, Max, IsNotEmpty } from 'class-validator';

export class AddToCartRequest {
    @ApiProperty({
        description: 'ID of the buyer (user)',
        example: 'user_123',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    buyerId: string;

    @ApiProperty({
        description: 'ID of the announce to add to cart',
        example: 'announce_456',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    announceId: string;

    @ApiProperty({
        description: 'Quantity of the item to add',
        example: 2,
        minimum: 1,
        maximum: 99,
        default: 1
    })
    @IsInt()
    @Min(1)
    @Max(99)
    @IsOptional()
    quantity?: number = 1;

    @ApiProperty({
        description: 'Optional coupon ID from negotiation',
        example: 'coupon_789',
        required: false
    })
    @IsString()
    @IsOptional()
    couponId?: string;
}