import { IsEmail, IsNotEmpty } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class LoginDto {
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('email') })
  email: string;

  @IsNotEmpty({ message: validationMessages.isNotEmpty('password') })
  password: string;
}
