import { IsEmail, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class VerifyAccountDto {
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'Adresse email utilisée pour l’inscription',
  })
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;

  @ApiProperty({
    example: '123456',
    description: 'Code de vérification à 6 chiffres envoyé par email',
    minLength: 6,
    maxLength: 6,
  })
  @IsNotEmpty({
    message: validationMessages.isNotEmpty('Code de vérification'),
  })
  @Length(6, 6, {
    message: validationMessages.length('Code de vérification', 6, 6),
  })
  code: string;
}
