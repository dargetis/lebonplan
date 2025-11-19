import { Controller, Post, Body, HttpCode, HttpStatus, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { GeocodingService } from '../services/geocoding.service';
import { GeocodeAddressDto, ReverseGeocodeDto } from '../dto/geocode-address.dto';

@ApiTags('Address')
@Controller('address')
@Public()
export class AddressController {
  constructor(
    private readonly geocodingService: GeocodingService,
    private readonly logger: LoggerService
  ) {}

  @Post('geocode')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Geocode an address to coordinates' })
  @ApiResponse({
    status: 200,
    description: 'Address geocoded successfully',
    schema: {
      type: 'object',
      properties: {
        latitude: { type: 'number', example: 4.0511 },
        longitude: { type: 'number', example: 9.7679 },
        formattedAddress: { type: 'string', example: '123 Avenue de la Liberté, Douala, Cameroon' },
        city: { type: 'string', example: 'Douala' },
        placeId: { type: 'string', example: 'ChIJX8rQ-oI4YRARvKJl4a3ZXUE' }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid address or geocoding failed' })
  async geocodeAddress(@Body() dto: GeocodeAddressDto) {
    this.logger.info('Geocoding address', { address: dto.address, city: dto.city });

    const result = await this.geocodingService.geocodeAddress(dto.address, dto.city);

    return result;
  }

  @Get('reverse-geocode')
  @ApiOperation({ summary: 'Reverse geocode coordinates to address' })
  @ApiResponse({
    status: 200,
    description: 'Coordinates reverse geocoded successfully',
    schema: {
      type: 'object',
      properties: {
        latitude: { type: 'number', example: 4.0511 },
        longitude: { type: 'number', example: 9.7679 },
        formattedAddress: { type: 'string', example: '123 Avenue de la Liberté, Douala, Cameroon' },
        city: { type: 'string', example: 'Douala' },
        placeId: { type: 'string', example: 'ChIJX8rQ-oI4YRARvKJl4a3ZXUE' }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid coordinates or reverse geocoding failed' })
  async reverseGeocode(@Query() query: ReverseGeocodeDto) {
    this.logger.info('Reverse geocoding coordinates', {
      latitude: query.latitude,
      longitude: query.longitude
    });

    const result = await this.geocodingService.reverseGeocode(
      query.latitude,
      query.longitude
    );

    return result;
  }
}
