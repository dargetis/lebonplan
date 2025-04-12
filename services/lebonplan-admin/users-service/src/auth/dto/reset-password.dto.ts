import { IsEmail, IsNotEmpty, Length } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class ResetPasswordDto {
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;

  @IsNotEmpty({
    message: validationMessages.isNotEmpty('Code de vérification'),
  })
  @Length(6, 6, {
    message: validationMessages.length('Code de vérification', 6, 6),
  })
  code: string;

  @IsNotEmpty({ message: validationMessages.isNotEmpty('Mot de passe') })
  @Length(6, 64, {
    message: validationMessages.length('Mot de passe', 6, 64),
  })
  newPassword: string;
}
