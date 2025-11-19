import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { DeliveryPricingService } from '../services/delivery-pricing.service';
import { CalculateRoutesDto } from '../dto/calculate-routes.dto';

@ApiTags('Pricing')
@Controller('delivery')
@Public()
export class PricingController {
  constructor(
    private readonly deliveryPricingService: DeliveryPricingService,
    private readonly logger: LoggerService
  ) {}

  @Post('calculate-routes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate available delivery routes and pricing',
    description: 'Returns all available delivery routes with detailed steps and pricing breakdown (BUYER/SELLER)'
  })
  @ApiResponse({
    status: 200,
    description: 'Routes calculated successfully',
    schema: {
      type: 'object',
      properties: {
        routes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              routeId: { type: 'string', example: 'intra-rp-bessengue' },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    step: { type: 'number', example: 1 },
                    type: {
                      type: 'string',
                      enum: ['SELLER_DEPOSIT', 'INTRA_CITY_TRANSFER', 'INTER_CITY_TRANSPORT', 'BUYER_PICKUP'],
                      example: 'SELLER_DEPOSIT'
                    },
                    description: { type: 'string', example: 'Vendeur dépose au point relais' },
                    relayPoint: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        address: { type: 'string' },
                        city: { type: 'string' }
                      }
                    },
                    stepPriceFCFA: { type: 'number', example: 0 },
                    paidBy: {
                      type: 'string',
                      enum: ['BUYER', 'SELLER', 'FREE'],
                      example: 'FREE'
                    }
                  }
                }
              },
              weightKg: { type: 'number', example: 2 },
              buyerPriceFCFA: { type: 'number', example: 7000 },
              sellerPriceFCFA: { type: 'number', example: 0 },
              totalPriceFCFA: { type: 'number', example: 7000 },
              estimatedDays: { type: 'number', example: 1 }
            }
          }
        },
        count: { type: 'number', example: 1 }
      }
    }
  })
  @ApiResponse({ status: 404, description: 'No routes available or announcement not found' })
  @ApiResponse({ status: 400, description: 'Invalid request parameters or announcement data' })
  async calculateRoutes(@Body() dto: CalculateRoutesDto) {
    this.logger.info('Calculating delivery routes', dto);

    const result = await this.deliveryPricingService.calculateDeliveryRoutes({
      announceId: dto.announceId,
      buyerSelectedRelayPointId: dto.buyerSelectedRelayPointId
    });

    this.logger.info('Routes calculated', {
      routesCount: result.count,
      announceId: dto.announceId
    });

    return result;
  }
}
