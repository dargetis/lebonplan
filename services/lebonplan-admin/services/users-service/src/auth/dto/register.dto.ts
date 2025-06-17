import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class RegisterDto {
  @ApiProperty({
    example: 'jean.dupont@example.com',
    description: 'Adresse email de l’utilisateur',
  })
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;

  @ApiProperty({
    example: 'StrongPass123',
    description: 'Mot de passe (minimum 6 caractères)',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Mot de passe') })
  @MinLength(6, {
    message: validationMessages.minLength('Mot de passe', 6),
  })
  password: string;
}
