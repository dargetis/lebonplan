import { IsString, IsNotEmpty, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CalculateCostDto {
    @ApiProperty({
        description: 'Calculated routes ID',
        example: 'uuid-123'
    })
    @IsString()
    @IsNotEmpty()
    calculatedRoutesId: string;

    @ApiProperty({
        description: 'Selected route IDs grouped by seller (JSON object: { "sellerId": "routeId" })',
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


