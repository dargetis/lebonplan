import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CalculateCommissionDto {
  @ApiProperty({
    description: 'Montant de l\'annonce',
    example: 15000,
    minimum: 0,
  })
  @IsNumber({}, { message: 'Le montant doit être un nombre' })
  @Min(0, { message: 'Le montant ne peut pas être négatif' })
  @Type(() => Number)
  amount: number;

  @ApiProperty({
    description: 'ID de la catégorie de l\'annonce',
    example: '507f1f77bcf86cd799439011',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'L\'ID de la catégorie doit être une chaîne de caractères' })
  categoryId?: string;
}
