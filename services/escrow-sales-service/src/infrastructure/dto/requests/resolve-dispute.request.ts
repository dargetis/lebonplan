import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsIn, IsOptional, IsNumber, Min, IsNotEmpty, MaxLength } from 'class-validator';

export class ResolveDisputeRequest {
    @ApiProperty({
        description: 'Type de résolution',
        enum: ['REFUND', 'PARTIAL_REFUND', 'NORMAL']
    })
    @IsString()
    @IsIn(['REFUND', 'PARTIAL_REFUND', 'NORMAL'])
    resolution!: 'REFUND' | 'PARTIAL_REFUND' | 'NORMAL';

    @ApiPropertyOptional({ description: 'Montant remboursé à l\'acheteur (centimes). Requis si resolution = PARTIAL_REFUND' })
    @IsOptional()
    @IsNumber()
    @Min(1)
    refundAmount?: number;

    @ApiPropertyOptional({ description: 'Note de résolution' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(2000)
    resolutionNote?: string;
}
