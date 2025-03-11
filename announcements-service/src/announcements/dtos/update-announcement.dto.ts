// src/announcements/dtos/update-announcement.dto.ts
import { IsOptional, IsString, IsNumber, IsInt } from 'class-validator';

export class UpdateAnnouncementDto {
    @IsOptional()
    @IsString()
    title?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsNumber()
    price?: number;

    @IsOptional()
    @IsString()
    condition?: string;

    @IsOptional()
    @IsString()
    location?: string;

    @IsOptional()
    @IsString()
    city?: string;

    @IsOptional()
    @IsString()
    district?: string;

    @IsOptional()
    @IsString()
    brand?: string;

    @IsOptional()
    @IsInt()
    stockQuantity?: number;

    @IsOptional()
    @IsString()
    categoryId?: string;
}
