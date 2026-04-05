import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, Min, Max, IsNotEmpty } from 'class-validator';

export class AddToCartRequest {
    @ApiProperty({
        description: 'ID of the announce to add to cart',
        example: 'announce_456',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    announceId: string;

    @ApiProperty({
        description: 'Quantity to add (positive) or remove (negative). Cannot bring item quantity to 0 — use delete for that.',
        example: 2,
        minimum: -98,
        maximum: 99,
        default: 1
    })
    @IsInt()
    @Min(-98)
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