import { IsEmail, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class verifyResetCodeDto {
  @ApiProperty({
    example: 'jean.dupont@example.com',
    description: "L'adresse email associée au compte",
  })
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Email') })
  email: string;

  @ApiProperty({
    example: '123456',
    description: 'Code de vérification reçu par email',
  })
  @IsNotEmpty({
    message: validationMessages.isNotEmpty('Code de vérification'),
  })
  @Length(6, 6, {
    message: validationMessages.length('Code de vérification', 6, 6),
  })
  code: string;
}
