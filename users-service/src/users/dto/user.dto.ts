import { Exclude, Expose } from 'class-transformer';
import {
  IsEmail,
  IsString,
  IsOptional,
  IsBoolean,
  IsDate,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class RoleDto {
  @IsString()
  @Expose()
  roleName: string;
}

export class UserDto {
  @Expose()
  id: number;

  @IsEmail()
  @Expose()
  email: string;

  @IsString()
  @Expose()
  username: string;

  @IsOptional()
  @IsString()
  @Expose()
  phone?: string;

  @IsOptional()
  @IsString()
  @Expose()
  profilePicture?: string;

  @IsBoolean()
  @Expose()
  emailVerified: boolean;

  @IsDate()
  @Type(() => Date)
  @Expose()
  createdAt: Date;

  @IsDate()
  @Type(() => Date)
  @Expose()
  updatedAt: Date;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleDto)
  @Expose()
  roles: RoleDto[];

  @Exclude()
  passwordHash: string;
}
