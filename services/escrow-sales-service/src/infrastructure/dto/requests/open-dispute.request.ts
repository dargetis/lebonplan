import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class OpenDisputeRequest {
    @ApiProperty({ description: 'Description du litige (déclaration initiale de l\'acheteur)' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(5000)
    description!: string;
}
