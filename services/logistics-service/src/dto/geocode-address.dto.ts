import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GeocodeAddressDto {
  @ApiProperty({
    description: 'Address to geocode',
    example: '123 Avenue de la Liberté, Douala'
  })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiPropertyOptional({
    description: 'City name to help narrow down results',
    example: 'Douala'
  })
  @IsString()
  @IsOptional()
  city?: string;
}

export class ReverseGeocodeDto {
  @ApiProperty({
    description: 'Latitude',
    example: 4.0511
  })
  @IsNotEmpty()
  latitude: number;

  @ApiProperty({
    description: 'Longitude',
    example: 9.7679
  })
  @IsNotEmpty()
  longitude: number;
}
