import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export const USER_STATUS_VALUES = ['active', 'blocked', 'restricted'] as const;
export type UserStatus = (typeof USER_STATUS_VALUES)[number];

export class UpdateUserStatusDto {
  @ApiProperty({
    enum: USER_STATUS_VALUES,
    example: 'blocked',
    description: 'Statut du compte : active (peut se connecter), blocked ou restricted (connexion refusée)',
  })
  @IsIn(USER_STATUS_VALUES, {
    message: `Le statut doit être l'un des suivants : ${USER_STATUS_VALUES.join(', ')}`,
  })
  status: UserStatus;
}
