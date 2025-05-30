import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    HttpStatus,
    HttpException,
    Req
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiParam,
    ApiBody
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';

import { CreateNegotiationCouponUseCase } from '../../application/use-cases/commands/create-negotiation-coupon.usecase';
import { GetNegotiationCouponUseCase } from '../../application/use-cases/queries/get-negotiation-coupon.usecase';
import { CreateNegotiationCouponCommand } from '../../application/use-cases/commands/create-negotiation-coupon.command';
import { GetNegotiationCouponQuery } from '../../application/use-cases/queries/get-negotiation-coupon.query';

import { CreateNegotiationCouponRequest } from '../dto/requests/create-negotiation-coupon.request';
import {
    CreateNegotiationCouponResponse,
    NegotiationCouponResponse
} from '../dto/responses/negotiation-coupon.response';
import { ApiErrorResponse } from '../dto/responses/common.response';

@ApiTags('Negotiation Coupons')
@Controller('api/v1/negotiations')
export class NegotiationCouponController {
    constructor(
        private readonly createNegotiationCouponUseCase: CreateNegotiationCouponUseCase,
        private readonly getNegotiationCouponUseCase: GetNegotiationCouponUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post(':negotiationId/coupons')
    @ApiOperation({
        summary: 'Create negotiation coupon',
        description: 'Seller creates a discount coupon for a negotiation with a custom final price'
    })
    @ApiParam({
        name: 'negotiationId',
        description: 'ID of the negotiation',
        example: 'nego_123'
    })
    @ApiBody({ type: CreateNegotiationCouponRequest })
    @ApiResponse({
        status: 201,
        description: 'Coupon created successfully',
        type: CreateNegotiationCouponResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Bad request - validation errors',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 403,
        description: 'Not authorized to create coupon for this negotiation',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Negotiation not found',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 409,
        description: 'Business rule violation (e.g., negotiation inactive, invalid price)',
        type: ApiErrorResponse
    })
    async createNegotiationCoupon(
        @Param('negotiationId') negotiationId: string,
        @Body() request: CreateNegotiationCouponRequest,
        @Req() req: any
    ): Promise<CreateNegotiationCouponResponse> {
        try {
            const logger = req.logger || this.logger;

            logger.info('Create negotiation coupon request received', {
                negotiationId,
                sellerId: request.sellerId,
                finalPrice: request.finalPrice,
                finalPriceInFCFA: request.finalPrice / 100
            });

            // Validation de cohérence
            if (negotiationId !== request.negotiationId) {
                throw new HttpException(
                    'Negotiation ID in URL must match negotiation ID in request body',
                    HttpStatus.BAD_REQUEST
                );
            }

            // Validate parameters
            if (!negotiationId || negotiationId.trim().length === 0) {
                throw new HttpException('Negotiation ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create command from request
            const command = new CreateNegotiationCouponCommand(
                request.negotiationId,
                request.sellerId,
                request.finalPrice
            );

            // Execute use case
            const result = await this.createNegotiationCouponUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Create negotiation coupon failed', {
                    error: result.error,
                    negotiationId,
                    sellerId: request.sellerId
                });

                // Map business errors to appropriate HTTP status
                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('Not authorized')) {
                    throw new HttpException(result.error, HttpStatus.FORBIDDEN);
                }
                if (result.error.includes('cannot') ||
                    result.error.includes('invalid') ||
                    result.error.includes('inactive') ||
                    result.error.includes('greater than')) {
                    throw new HttpException(result.error, HttpStatus.CONFLICT);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Negotiation coupon created successfully', {
                couponId: result.value.couponId,
                code: result.value.code,
                negotiationId: result.value.negotiationId,
                discountPercentage: result.value.discountPercentage
            });

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in create negotiation coupon endpoint', error as Error, {
                negotiationId,
                sellerId: request.sellerId
            });

            throw new HttpException(
                'An unexpected error occurred while creating negotiation coupon',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':negotiationId/coupons/user/:userId')
    @ApiOperation({
        summary: 'Get negotiation coupon',
        description: 'Retrieve coupon details for a specific negotiation (buyer or seller can access)'
    })
    @ApiParam({
        name: 'negotiationId',
        description: 'ID of the negotiation',
        example: 'nego_123'
    })
    @ApiParam({
        name: 'userId',
        description: 'ID of the requesting user (must be participant in negotiation)',
        example: 'user_456'
    })
    @ApiResponse({
        status: 200,
        description: 'Coupon retrieved successfully (or null if no coupon exists)',
        type: NegotiationCouponResponse,
        schema: {
            oneOf: [
                { $ref: '#/components/schemas/NegotiationCouponResponse' },
                { type: 'null' }
            ]
        }
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid parameters',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 403,
        description: 'User not authorized to view coupon for this negotiation',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Negotiation not found',
        type: ApiErrorResponse
    })
    async getNegotiationCoupon(
        @Param('negotiationId') negotiationId: string,
        @Param('userId') userId: string,
        @Req() req: any
    ): Promise<NegotiationCouponResponse | null> {
        try {
            const logger = req.logger || this.logger;

            logger.info('Get negotiation coupon request received', {
                negotiationId,
                userId
            });

            // Validate parameters
            if (!negotiationId || negotiationId.trim().length === 0) {
                throw new HttpException('Negotiation ID is required', HttpStatus.BAD_REQUEST);
            }

            if (!userId || userId.trim().length === 0) {
                throw new HttpException('User ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query
            const query = new GetNegotiationCouponQuery(negotiationId, userId);

            // Execute use case
            const result = await this.getNegotiationCouponUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get negotiation coupon failed', {
                    error: result.error,
                    negotiationId,
                    userId
                });

                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('Not authorized')) {
                    throw new HttpException(result.error, HttpStatus.FORBIDDEN);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            if (result.value === null) {
                logger.info('No coupon found for negotiation', {
                    negotiationId,
                    userId
                });
            } else {
                logger.info('Negotiation coupon retrieved successfully', {
                    negotiationId,
                    userId,
                    couponId: result.value.couponId,
                    isActive: result.value.isActive
                });
            }

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get negotiation coupon endpoint', error as Error, {
                negotiationId,
                userId
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving negotiation coupon',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}