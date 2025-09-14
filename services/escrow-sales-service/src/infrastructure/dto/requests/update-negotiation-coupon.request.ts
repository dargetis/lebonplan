import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsNumber, IsPositive, IsDateString, IsString, MaxLength, Min, Max } from 'class-validator';

export class UpdateNegotiationCouponRequest {
    @ApiPropertyOptional({
        description: 'New final price for the coupon in centimes FCFA (optional)',
        example: 12000000,
        minimum: 1,
        maximum: 999999999
    })
    @IsOptional()
    @IsNumber({}, { message: 'Final price must be a number' })
    @IsPositive({ message: 'Final price must be positive' })
    @Min(1, { message: 'Final price must be at least 1 centime' })
    @Max(999999999, { message: 'Final price cannot exceed 999,999,999 centimes' })
    finalPrice?: number;

    @ApiPropertyOptional({
        description: 'New expiration date for the coupon (optional)',
        example: '2025-12-31T23:59:59Z',
        type: String,
        format: 'date-time'
    })
    @IsOptional()
    @IsDateString({}, { message: 'Expiration date must be a valid ISO date string' })
    expiresAt?: string;

    @ApiPropertyOptional({
        description: 'Reason for updating the coupon (optional)',
        example: 'Price adjustment after negotiation',
        maxLength: 500
    })
    @IsOptional()
    @IsString({ message: 'Reason must be a string' })
    @MaxLength(500, { message: 'Reason cannot exceed 500 characters' })
    reason?: string;

    // Convert string dates to Date objects for use case
    get expiresAtDate(): Date | undefined {
        return this.expiresAt ? new Date(this.expiresAt) : undefined;
    }
}