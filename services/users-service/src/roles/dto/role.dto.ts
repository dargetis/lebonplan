import { IsNotEmpty, IsIn } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class RoleDto {
  @IsNotEmpty({ message: validationMessages.isNotEmpty('rôle') })
  @IsIn(['admin', 'user', 'transporter', 'relay_point_representative', 'agency_owner'], {
    message: 'Le rôle fourni est invalide',
  })
  role: string;
}
