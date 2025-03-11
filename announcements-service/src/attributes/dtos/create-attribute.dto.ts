// src/attributes/dtos/create-attribute.dto.ts
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateAttributeDto {
    @IsNotEmpty()
    @IsString()
    name: string;

    @IsNotEmpty()
    @IsString()
    value: string;

    @IsNotEmpty()
    @IsString()
    announcementId: string;
}
