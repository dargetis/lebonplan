import { IsNotEmpty, MinLength } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class ResetPasswordDto {
  @IsNotEmpty({ message: validationMessages.isNotEmpty('ancien mot de passe') })
  oldPass: string;

  @IsNotEmpty({
    message: validationMessages.isNotEmpty('nouveau mot de passe'),
  })
  @MinLength(6, {
    message: validationMessages.minLength('nouveau mot de passe', 6),
  })
  newPass: string;
}
