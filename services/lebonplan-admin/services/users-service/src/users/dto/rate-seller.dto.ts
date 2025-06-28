import { IsNumber, Min, Max, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RateSellerDto {
  @ApiProperty({
    example: 4.5,
    minimum: 1,
    maximum: 5,
    description: 'Note entre 1 et 5',
  })
  @IsNumber()
  @Min(1)
  @Max(5)
  score: number;

  @ApiProperty({
    example: 'Excellent vendeur, livraison rapide',
    description: 'Commentaire facultatif',
    required: false,
  })
  @IsOptional()
  @IsString()
  comment?: string;
}
