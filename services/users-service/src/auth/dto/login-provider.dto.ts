import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class LoginProviderDto {
  @ApiProperty({
    example: 'google',
    description: 'Provider social supporté',
  })
  @IsString()
  @IsNotEmpty({ message: validationMessages.isNotEmpty('provider') })
  @IsIn(['google'], { message: 'Provider non supporté.' })
  provider: 'google';

  @ApiProperty({
    example: 'eyJhbGciOiJSUzI1NiIsImtpZCI6Ij...',
    description: 'ID token fourni par le provider',
  })
  @IsString()
  @IsNotEmpty({ message: validationMessages.isNotEmpty('token') })
  token: string;
}
