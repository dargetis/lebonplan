import { IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'AncienMotDePasse123!',
    description: 'Votre ancien mot de passe actuel',
  })
  @IsNotEmpty({ message: validationMessages.isNotEmpty('ancien mot de passe') })
  oldPass: string;

  @ApiProperty({
    example: 'NouveauMotDePasse456!',
    description: 'Votre nouveau mot de passe (au moins 6 caractères)',
  })
  @IsNotEmpty({
    message: validationMessages.isNotEmpty('nouveau mot de passe'),
  })
  @MinLength(6, {
    message: validationMessages.minLength('nouveau mot de passe', 6),
  })
  newPass: string;
}
