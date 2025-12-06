import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length, Matches, IsObject } from 'class-validator';

export class CreateOrderFromCartRequest {
    @ApiProperty({
        description: 'Buyer phone number',
        example: '+237690123456',
        minLength: 10,
        maxLength: 15
    })
    @IsString()
    @IsNotEmpty()
    @Length(10, 15)
    @Matches(/^\+?[1-9]\d{1,14}$/, {
        message: 'Phone number must be a valid international format'
    })
    buyerPhone: string;

    @ApiProperty({
        description: 'Relay point ID for delivery',
        example: 'relay_point_123'
    })
    @IsString()
    @IsNotEmpty()
    relayPointId: string;

    @ApiProperty({
        description: 'Buyer address ID',
        example: 'address-uuid-123'
    })
    @IsString()
    @IsNotEmpty()
    buyerAddressId: string;

    @ApiProperty({
        description: 'Calculated routes ID from logistics service',
        example: 'calculated-routes-uuid-123'
    })
    @IsString()
    @IsNotEmpty()
    calculatedRoutesId: string;

    @ApiProperty({
        description: 'Selected route IDs by seller (JSON object: { "sellerId": "routeId" })',
        example: { 'seller-123': 'route-uuid-456', 'seller-789': 'route-uuid-012' },
        type: 'object',
        additionalProperties: {
            type: 'string'
        }
    })
    @IsObject()
    @IsNotEmpty()
    selectedRouteIds: Record<string, string>;
}