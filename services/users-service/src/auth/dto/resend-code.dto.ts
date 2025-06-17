import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class ResendCodeDto {
  @ApiProperty({
    example: 'jean.dupont@example.com',
    description:
      'Adresse email de l’utilisateur pour recevoir un nouveau code de vérification',
  })
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;
}
