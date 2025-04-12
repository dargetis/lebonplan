import { IsEmail, IsNotEmpty } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class ForgetPasswordDto {
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('email') })
  email: string;
}
