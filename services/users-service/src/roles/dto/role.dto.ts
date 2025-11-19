import { IsNotEmpty, IsIn, IsOptional, IsString } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

export class RoleDto {
  @IsNotEmpty({ message: validationMessages.isNotEmpty('rôle') })
  @IsIn(['admin', 'user', 'transporter', 'relay_point_representative', 'agency_owner'], {
    message: 'Le rôle fourni est invalide',
  })
  role: string;
}

export class CreateRoleDto {
  @IsNotEmpty({ message: validationMessages.isNotEmpty('nom du rôle') })
  @IsString()
  roleName: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  roleName?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
