import { IsOptional, IsString, IsUrl } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  phone?: string;

  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsUrl({}, { message: 'L’URL de la photo de profil est invalide' })
  profilePicture?: string;
}
