import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsString, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SelectedRouteDto {
    @ApiProperty({ example: 'seller-123' })
    @IsString()
    @IsNotEmpty()
    sellerId: string;

    @ApiProperty({ example: 'cm:douala' })
    @IsString()
    @IsNotEmpty()
    depositCity: string;

    @ApiProperty({ example: 'route-uuid-456' })
    @IsString()
    @IsNotEmpty()
    routeId: string;
}

export class CalculateCostDto {
    @ApiProperty({
        description: 'Calculated routes ID',
        example: 'uuid-123'
    })
    @IsString()
    @IsNotEmpty()
    calculatedRoutesId: string;

    @ApiProperty({
        description: 'Selected routes, one explicit tuple per seller',
        type: [SelectedRouteDto],
        example: [
            { sellerId: 'seller-123', depositCity: 'cm:douala', routeId: 'route-uuid-456' },
            { sellerId: 'seller-789', depositCity: 'cm:yaounde', routeId: 'route-uuid-012' }
        ]
    })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => SelectedRouteDto)
    selectedRoutes: SelectedRouteDto[];
}
