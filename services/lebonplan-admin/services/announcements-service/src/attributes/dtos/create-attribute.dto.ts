// src/attributes/dto/create-attribute.dto.ts

import { IsNotEmpty, IsString, IsMongoId } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class CreateAttributeDto {
  @ApiProperty({
    example: 'Couleur',
    description: "Nom de l'attribut",
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Nom de l’attribut') })
  @IsString({ message: validationMessages.isString('Nom de l’attribut') })
  name: string;

  @ApiProperty({
    example: 'Rouge',
    description: "Valeur de l'attribut",
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Valeur') })
  @IsString({ message: validationMessages.isString('Valeur') })
  value: string;

  @ApiProperty({
    example: '60d0fe4f5311236168a109ca',
    description: "ID de l'annonce (ObjectId MongoDB)",
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('AnnouncementId') })
  @IsMongoId({ message: validationMessages.isMongoId('AnnouncementId') })
  announcementId: string;
}
