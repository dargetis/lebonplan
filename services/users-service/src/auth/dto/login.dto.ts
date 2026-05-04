import { IsBoolean, IsEmail, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class LoginDto {
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'Adresse email de l’utilisateur',
  })
  @IsEmail({}, { message: validationMessages.isEmail })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('email') })
  email: string;

  @ApiProperty({
    example: 'secret123',
    description: 'Mot de passe de l’utilisateur',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('password') })
  password: string;

  @ApiProperty({
    example: true,
    description:
      'Quand vrai, la session peut rester active plus longtemps entre les visites.',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  stayConnected?: boolean;
}
