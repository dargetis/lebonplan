// src/announcements/dtos/search-announcement.dto.ts
import { IsOptional, IsString, IsNumber, IsInt } from 'class-validator';

export class SearchAnnouncementDto {
    @IsOptional()
    @IsString()
    keyword?: string;

    @IsOptional()
    @IsString()
    location?: string;

    // On peut décider de passer un minPrice et maxPrice
    @IsOptional()
    @IsNumber()
    minPrice?: number;

    @IsOptional()
    @IsNumber()
    maxPrice?: number;

    @IsOptional()
    @IsString()
    categoryId?: string;

    // Pagination
    @IsOptional()
    @IsInt()
    page?: number;

    @IsOptional()
    @IsInt()
    limit?: number;
}
