import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { validationMessages } from '../../common/validation-messages';

/**
 * Objet vendeur pour la création d’annonce (contexte admin).
 * Envoyé par le front quand l’admin crée une annonce pour un autre utilisateur.
 */
export class SellerDto {
  @ApiProperty({ example: 42, description: 'ID du vendeur' })
  @Type(() => Number)
  @IsInt({ message: validationMessages.isInt('ID vendeur') })
  id: number;

  @ApiProperty({ example: 'johndoe', description: 'Username du vendeur' })
  @IsString({ message: validationMessages.isString('Username vendeur') })
  username: string;

  @ApiProperty({ example: 'john@example.com', description: 'Email du vendeur' })
  @IsString({ message: validationMessages.isString('Email vendeur') })
  email: string;

  @ApiPropertyOptional({ example: 4.5, description: 'Note moyenne du vendeur' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: validationMessages.isNumber('Note vendeur') })
  @Min(0, { message: validationMessages.min('Note vendeur', 0) })
  rate?: number;

  @ApiPropertyOptional({ example: 12, description: 'Nombre d\'avis du vendeur' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: validationMessages.isInt('Nombre d\'avis vendeur') })
  @Min(0, { message: validationMessages.min('Nombre d\'avis vendeur', 0) })
  rateCount?: number;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg', description: 'Photo de profil' })
  @IsOptional()
  @IsString({ message: validationMessages.isString('Photo de profil') })
  profilePicture?: string | null;
}
