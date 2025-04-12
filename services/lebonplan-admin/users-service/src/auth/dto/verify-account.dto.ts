import { IsEmail, IsNotEmpty, Length } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class VerifyAccountDto {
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
}
