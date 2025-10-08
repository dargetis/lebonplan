import { IsNumber, Min, Max, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RateSellerDto {
  @ApiProperty({
    example: 4.5,
    description: 'Note attribuée au vendeur (entre 1 et 5)',
  })
  @IsNumber()
  @Min(1)
  @Max(5)
  score: number;

  @ApiProperty({ example: 'Très bon vendeur, je recommande.', required: false })
  @IsOptional()
  @IsString()
  comment?: string;
}
