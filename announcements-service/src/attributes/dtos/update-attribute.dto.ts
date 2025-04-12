// src/attributes/dtos/update-attribute.dto.ts
import { IsOptional, IsString } from 'class-validator';

export class UpdateAttributeDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    value?: string;
}
