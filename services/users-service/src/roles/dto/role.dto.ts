import { IsNotEmpty, IsIn } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class RoleDto {
  @IsNotEmpty({ message: validationMessages.isNotEmpty('rôle') })
  @IsIn(['admin', 'user', 'moderator'], {
    message: 'Le rôle fourni est invalide',
  })
  role: string;
}
