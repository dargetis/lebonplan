import { IsEmail, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'jean.dupont@example.com',
    description: "L'adresse email associée au compte",
  })
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;

  @ApiProperty({
    example: '123456',
    description: 'Code de vérification reçu par email',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Code de vérification') })
  @Length(6, 6, {
    message: validationMessages.length('Code de vérification', 6, 6),
  })
  code: string;

  @ApiProperty({
    example: 'NouveauPass123!',
    description: 'Nouveau mot de passe à définir',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Mot de passe') })
  @Length(6, 64, {
    message: validationMessages.length('Mot de passe', 6, 64),
  })
  newPassword: string;
}
