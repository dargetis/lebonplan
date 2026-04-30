import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';

/**
 * Accepte string ou number, normalise en number.
 * Utilise Number() (pas parseInt/parseFloat) pour supporter les décimales quand
 * le client envoie des coordonnées en string (ex: "4.056" → 4.056). Un cast
 * entier créerait des erreurs métier (géolocalisation, précision).
 */
function toNumber({ value }: { value: unknown }): number | undefined {
    if (value === undefined || value === null) return undefined;
    if (typeof value === 'number' && !Number.isNaN(value)) return value;
    if (typeof value === 'string') { const n = Number(value); return Number.isNaN(n) ? undefined : n; }
    return undefined;
}

export class CreateAddressDto {
    @ApiProperty({
        description: 'Identifiant Google Place (obligatoire)',
        example: 'ChIJX8rQ-oI4YRARvKJl4a3ZXUE'
    })
    @IsString()
    @IsNotEmpty()
    placeId: string;

    @ApiProperty({
        description: 'Latitude (string ou number acceptés)',
        example: 4.0511
    })
    @Transform(toNumber)
    @IsNumber({}, { message: 'La latitude doit être un nombre' })
    latitude: number;

    @ApiProperty({
        description: 'Longitude (string ou number acceptés)',
        example: 9.7679
    })
    @Transform(toNumber)
    @IsNumber({}, { message: 'La longitude doit être un nombre' })
    longitude: number;

    @ApiProperty({
        description: 'Précision en mètres (string ou number acceptés)',
        example: 10,
        minimum: 0
    })
    @Transform(toNumber)
    @IsNumber({}, { message: 'La précision doit être un nombre' })
    @Min(0, { message: 'La précision doit être positive ou nulle' })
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

