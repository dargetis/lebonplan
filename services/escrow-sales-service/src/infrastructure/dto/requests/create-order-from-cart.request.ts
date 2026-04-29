import { ApiProperty } from '@nestjs/swagger';
import {
    IsArray,
    IsNotEmpty,
    IsString,
    Length,
    Matches,
    ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';

export class SelectedRouteRequestDto {
    @ApiProperty({
        description: 'Seller owning the selected route',
        example: 'seller-123'
    })
    @IsString()
    @IsNotEmpty()
    sellerId: string;

    @ApiProperty({
        description: 'Normalized deposit city key for the physical package group',
        example: 'cm:douala'
    })
    @IsString()
    @IsNotEmpty()
    depositCity: string;

    @ApiProperty({
        description: 'Selected route identifier for this seller',
        example: 'route-uuid-456'
    })
    @IsString()
    @IsNotEmpty()
    routeId: string;
}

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
        description: 'Selected routes, one explicit tuple per seller and deposit city',
        type: [SelectedRouteRequestDto],
        example: [
            { sellerId: 'seller-123', depositCity: 'cm:douala', routeId: 'route-uuid-456' },
            { sellerId: 'seller-789', depositCity: 'cm:yaounde', routeId: 'route-uuid-012' }
        ]
    })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => SelectedRouteRequestDto)
    selectedRoutes: SelectedRouteRequestDto[];
}
