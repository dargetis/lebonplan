import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length, Matches } from 'class-validator';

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
}