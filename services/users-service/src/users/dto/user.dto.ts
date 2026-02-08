import {
  IsEmail,
  IsString,
  IsOptional,
  IsBoolean,
  IsDate,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type, Exclude, Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class RoleDto {
  @ApiProperty({ example: 'admin', description: 'Nom du rôle' })
  @IsString()
  @Expose()
  roleName: string;

  @ApiProperty({ example: 'Accès complet à l’interface admin' })
  @IsOptional()
  @IsString()
  @Expose()
  description?: string;

  @ApiProperty({ example: 1 })
  @Expose()
  id: number;
}

export class UserDto {
  @ApiProperty({ example: 1 })
  @Expose()
  id: number;

  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @Expose()
  email: string;

  @ApiProperty({ example: 'john_doe' })
  @IsString()
  @Expose()
  username: string;

  @ApiProperty({ example: '+237690000000', required: false })
  @IsOptional()
  @IsString()
  @Expose()
  phone?: string;

  @ApiProperty({
    example: 'https://example.com/profile.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Expose()
  profilePicture?: string;

  @ApiProperty({ example: 4.5, description: 'Note moyenne vendeur', required: false })
  @IsOptional()
  @Expose()
  rate?: number;

  @ApiProperty({ example: 12, description: 'Nombre d\'avis', required: false })
  @IsOptional()
  @Expose()
  rateCount?: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  @Expose()
  emailVerified: boolean;

  @ApiProperty({ example: new Date().toISOString() })
  @IsDate()
  @Type(() => Date)
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: new Date().toISOString() })
  @IsDate()
  @Type(() => Date)
  @Expose()
  updatedAt: Date;

  @ApiProperty({ type: [RoleDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleDto)
  @Expose()
  roles: RoleDto[];

  @ApiProperty({ example: 'active', description: 'Statut du compte : active, blocked, restricted' })
  @IsOptional()
  @IsString()
  @Expose()
  status?: string;

  @Exclude()
  passwordHash: string;
}
