import { ApiProperty } from '@nestjs/swagger';
import {
    IsArray,
    IsBoolean,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    Length,
    Matches,
    ValidateIf,
    ValidateNested
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

function toBoolean(value: unknown): boolean {
    if (typeof value === 'boolean') return value;
    if (value === 'true' || value === '1') return true;
    if (value === 'false' || value === '0' || value === '') return false;
    return false;
}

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
        description: 'Buyer phone number (optional when payWithWalletOnly is true)',
        example: '+237690123456',
        minLength: 10,
        maxLength: 15,
        required: false,
    })
    @ValidateIf((request: CreateOrderFromCartRequest) => !request.payWithWalletOnly)
    @IsString()
    @IsNotEmpty()
    @Length(10, 15)
    @Matches(/^\+?[1-9]\d{1,14}$/, {
        message: 'Phone number must be a valid international format'
    })
    buyerPhone?: string;

    @ApiProperty({
        description: 'When true, the order will be paid entirely from the buyer wallet (no Mobile Money phone required)',
        example: false,
        required: false,
    })
    @IsOptional()
    @Transform(({ value }) => toBoolean(value))
    @IsBoolean()
    payWithWalletOnly?: boolean;

    @ApiProperty({
        description: 'Fulfillment mode chosen by the buyer',
        example: 'MANUAL',
        enum: ['MANUAL', 'LOGISTICS'],
        required: false
    })
    @IsOptional()
    @IsEnum(['MANUAL', 'LOGISTICS'])
    fulfillmentMode?: 'MANUAL' | 'LOGISTICS';

    @ApiProperty({
        description: 'Relay point ID for delivery',
        example: 'relay_point_123'
    })
    @IsOptional()
    @IsString()
    relayPointId?: string;

    @ApiProperty({
        description: 'Buyer address ID',
        example: 'address-uuid-123'
    })
    @IsOptional()
    @IsString()
    buyerAddressId?: string;

    @ApiProperty({
        description: 'Calculated routes ID from logistics service',
        example: 'calculated-routes-uuid-123'
    })
    @IsOptional()
    @IsString()
    calculatedRoutesId?: string;

    @ApiProperty({
        description: 'Selected routes, one explicit tuple per seller and deposit city',
        type: [SelectedRouteRequestDto],
        example: [
            { sellerId: 'seller-123', depositCity: 'cm:douala', routeId: 'route-uuid-456' },
            { sellerId: 'seller-789', depositCity: 'cm:yaounde', routeId: 'route-uuid-012' }
        ]
    })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => SelectedRouteRequestDto)
    selectedRoutes?: SelectedRouteRequestDto[];
}
