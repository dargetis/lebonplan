import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min, Max } from 'class-validator';

export class CreateNegotiationCouponRequest {
    @ApiProperty({
        description: 'Final price after discount in FCFA cents',
        example: 12000000,
        minimum: 1,
        maximum: 999999999
    })
    @IsInt()
    @Min(1)
    @Max(999999999)
    finalPrice: number;
}
