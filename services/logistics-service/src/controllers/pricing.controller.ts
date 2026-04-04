import { Controller, Post, Body, Headers, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { DeliveryPricingService } from '../services/delivery-pricing.service';
import { CalculateRoutesDto } from '../dto/calculate-routes.dto';

@ApiTags('Pricing')
@Controller('delivery')
export class PricingController {
  constructor(
    private readonly deliveryPricingService: DeliveryPricingService,
    private readonly logger: LoggerService
  ) { }

  @Post('calculate-routes')
  @Roles('user')
  @ApiBearerAuth('access-token') // ✅ Authentification requise
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate available delivery routes and pricing',
    description: 'Returns all available delivery routes with detailed steps and pricing breakdown (BUYER/SELLER). Requires authentication and sessionId in X-Session-Id header to avoid recalculation.'
  })
  @ApiHeader({
    name: 'X-Session-Id',
    description: 'Session ID (required) to avoid recalculation',
    required: true
  })
      @ApiResponse({
    status: 200,
    description: 'Routes calculated successfully',
    schema: {
      type: 'object',
      properties: {
        calculatedRoutesId: { type: 'string', example: 'uuid-123' },
        routes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              routeId: { type: 'string', example: 'uuid-route-123' },
              sellerId: { type: 'string', example: 'seller-123' },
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
                    priceFcfa: { type: 'number', example: 0 },
                    paidBy: {
                      type: 'string',
                      enum: ['BUYER', 'SELLER', 'FREE'],
                      example: 'FREE'
                    }
                  }
                }
              },
              weightGrams: { type: 'number', example: 2000 },
              buyerPriceFCFA: { type: 'number', example: 7000 },
              sellerPriceFCFA: { type: 'number', example: 0 },
              estimatedDays: { type: 'number', example: 1 }
            }
          }
        },
        count: { type: 'number', example: 1 }
      }
    }
  })
  @ApiResponse({ status: 404, description: 'No routes available or announcement not found' })
  @ApiResponse({ status: 400, description: 'Invalid request parameters, missing sessionId, or announcement data' })
  async calculateRoutes(
    @Body() dto: CalculateRoutesDto,
    @Headers('X-Session-Id') sessionId: string,
    @CurrentUser() user: AuthPayload // ✅ Authentification requise
  ) {
    if (!sessionId) {
      throw new BadRequestException('X-Session-Id header is required');
    }

    this.logger.info('Calculating delivery routes', { ...dto, sessionId, userId: user.id });

    const result = await this.deliveryPricingService.calculateDeliveryRoutes({
      announceIds: dto.announceIds,
      buyerAddressId: dto.buyerAddressId,
      buyerSelectedRelayPointId: dto.buyerSelectedRelayPointId,
      sessionId
    });

    this.logger.info('Routes calculated', {
      calculatedRoutesId: result.calculatedRoutesId,
      routesCount: result.count,
      announceIds: dto.announceIds
    });

    return result;
  }
}
