import { IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class ResetPasswordWithTokenDto {
  @ApiProperty({
    example: 'jean.dupont@example.com',
    description: 'Le nouveau mot de passe',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('Password') })
  newPassword: string;
}
