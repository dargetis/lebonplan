// src/attributes/dto/update-attribute.dto.ts

import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class UpdateAttributeDto {
  @ApiPropertyOptional({
    example: 'Couleur',
    description: "Nouveau nom de l'attribut",
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Nom de l’attribut') })
  name?: string;

  @ApiPropertyOptional({
    example: 'Rouge',
    description: "Nouvelle valeur de l'attribut",
  })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Valeur') })
  value?: string;
}
