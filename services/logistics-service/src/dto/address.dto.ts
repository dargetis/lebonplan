import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateAddressDto {
    @ApiProperty({
        description: 'Identifiant Google Place (obligatoire)',
        example: 'ChIJX8rQ-oI4YRARvKJl4a3ZXUE'
    })
    @IsString()
    @IsNotEmpty()
    placeId: string;

    @ApiProperty({
        description: 'Latitude (coordonnées envoyées par le frontend - on fait confiance au frontend)',
        example: 4.0511
    })
    @IsNumber({}, { message: 'La latitude doit être un nombre' })
    @Type(() => Number)
    latitude: number;

    @ApiProperty({
        description: 'Longitude (coordonnées envoyées par le frontend - on fait confiance au frontend)',
        example: 9.7679
    })
    @IsNumber({}, { message: 'La longitude doit être un nombre' })
    @Type(() => Number)
    longitude: number;

    @ApiProperty({
        description: 'Précision en mètres (précision GPS réelle ou 50m pour Google Places)',
        example: 10,
        minimum: 0
    })
    @IsNumber({}, { message: 'La précision doit être un nombre' })
    @Min(0, { message: 'La précision doit être positive ou nulle' })
    @Type(() => Number)
    accuracy: number;

    @ApiPropertyOptional({
        description: 'Adresse d\'affichage personnalisée (lisible par l\'humain, peut être modifiée)',
        example: '123 Avenue de la Liberté, Douala'
    })
    @IsOptional()
    @IsString()
    displayAddress?: string;

    @ApiPropertyOptional({
        description: 'Indique si l\'adresse d\'affichage est personnalisée (modifiée par l\'utilisateur)',
        example: false,
        default: false
    })
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    isCustomDisplayAddress?: boolean;

    @ApiPropertyOptional({
        description: 'Libellé de l\'adresse (ex: "Maison", "Bureau", "Adresse par défaut")',
        example: 'Maison'
    })
    @IsOptional()
    @IsString()
    label?: string;

    @ApiPropertyOptional({
        description: 'Indique si c\'est l\'adresse par défaut de l\'utilisateur',
        example: false,
        default: false
    })
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    isDefault?: boolean;
}

export class UpdateAddressDto {
    @ApiPropertyOptional({
        description: 'Adresse d\'affichage personnalisée (lisible par l\'humain, peut être modifiée)',
        example: '123 Avenue de la Liberté, Douala'
    })
    @IsOptional()
    @IsString()
    displayAddress?: string;

    @ApiPropertyOptional({
        description: 'Indique si l\'adresse d\'affichage est personnalisée (modifiée par l\'utilisateur)',
        example: true
    })
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    isCustomDisplayAddress?: boolean;

    @ApiPropertyOptional({
        description: 'Libellé de l\'adresse (ex: "Maison", "Bureau", "Adresse par défaut")',
        example: 'Bureau'
    })
    @IsOptional()
    @IsString()
    label?: string;

    @ApiPropertyOptional({
        description: 'Indique si c\'est l\'adresse par défaut de l\'utilisateur',
        example: true
    })
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    isDefault?: boolean;
}

