import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class SendForgetPasswordEmailDto {
  @ApiProperty({
    example: 'jean.dupont@example.com',
    description: 'Adresse email pour recevoir le code de réinitialisation',
  })
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('email') })
  email: string;
}
