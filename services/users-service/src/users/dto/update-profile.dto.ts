import { IsOptional, IsString, IsUrl } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    example: '+237690000000',
    description: 'Numéro de téléphone de l’utilisateur (optionnel)',
  })
  @IsOptional()
  @IsString({
    message: 'Le numéro de téléphone doit être une chaîne de caractères.',
  })
  phone?: string;

  @ApiPropertyOptional({
    example: 'toto_dev',
    description: "Nom d'utilisateur (optionnel)",
  })
  @IsOptional()
  @IsString({
    message: 'Le nom d’utilisateur doit être une chaîne de caractères.',
  })
  username?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/avatar.png',
    description: 'URL de la photo de profil (optionnel)',
  })
  @IsOptional()
  @IsUrl({}, { message: 'L’URL de la photo de profil est invalide.' })
  profilePicture?: string;
}
