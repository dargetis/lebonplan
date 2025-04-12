import { IsEmail, IsNotEmpty } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class ResendCodeDto {
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;
}
