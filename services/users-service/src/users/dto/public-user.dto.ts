import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsDate, IsOptional, IsString } from 'class-validator';

export class PublicUserDto {
  @ApiProperty({ example: 53 })
  @Expose()
  id: number;

  @ApiProperty({ example: 'vendeur-pro' })
  @IsString()
  @Expose()
  username: string;

  @ApiProperty({
    example: 'https://example.com/profile.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Expose()
  profilePicture?: string | null;

  @ApiProperty({ example: 4.7, required: false })
  @IsOptional()
  @Expose()
  rate?: number | null;

  @ApiProperty({ example: 18, required: false })
  @IsOptional()
  @Expose()
  rateCount?: number | null;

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
}
