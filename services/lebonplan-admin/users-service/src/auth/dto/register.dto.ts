import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class RegisterDto {
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;

  @IsNotEmpty({ message: validationMessages.isNotEmpty('Mot de passe') })
  @MinLength(6, {
    message: validationMessages.minLength('Mot de passe', 6),
  })
  password: string;
}
