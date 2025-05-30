import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsNotEmpty, Min, Max } from 'class-validator';

export class StartNegotiationRequest {
    @ApiProperty({
        description: 'ID of the buyer (user)',
        example: 'user_123',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    buyerId: string;

    @ApiProperty({
        description: 'ID of the announce to negotiate for',
        example: 'announce_456',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    announceId: string;

    @ApiProperty({
        description: 'Proposed price in FCFA cents',
        example: 12000000,
        minimum: 1,
        maximum: 999999999
    })
    @IsInt()
    @Min(1)
    @Max(999999999)
    proposedPrice: number;
}