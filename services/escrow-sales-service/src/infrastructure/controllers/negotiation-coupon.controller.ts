import {
    Controller,
    Post,
    Get,
    Put,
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
    ApiBody,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { CommandValidationError, QueryValidationError } from '../../domain/errors/domain.error';

import { CreateNegotiationCouponUseCase } from '../../application/use-cases/negotiations/commands/create-negotiation-coupon.usecase';
import { UpdateNegotiationCouponUseCase } from '../../application/use-cases/negotiations/commands/update-negotiation-coupon.usecase';
import { GetNegotiationCouponUseCase } from '../../application/use-cases/negotiations/queries/get-negotiation-coupon.usecase';
import { CreateNegotiationCouponCommand } from '../../application/use-cases/negotiations/commands/create-negotiation-coupon.command';
import { UpdateNegotiationCouponCommand } from '../../application/use-cases/negotiations/commands/update-negotiation-coupon.command';
import { GetNegotiationCouponQuery } from '../../application/use-cases/negotiations/queries/get-negotiation-coupon.query';

import { CreateNegotiationCouponRequest } from '../dto/requests/create-negotiation-coupon.request';
import { UpdateNegotiationCouponRequest } from '../dto/requests/update-negotiation-coupon.request';
import {
    CreateNegotiationCouponResponse,
    UpdateNegotiationCouponResponse,
    NegotiationCouponResponse
} from '../dto/responses/negotiation-coupon.response';
import {
    ApiErrorResponse,
    ApiStandardErrors,
    ApiError,
    ApiValidationErrors,
    ApiErrorWithDetails
} from '../dto/responses/common.response';

@ApiTags('Negotiation Coupons')
@ApiBearerAuth('access-token')
@Controller('negotiations')
export class NegotiationCouponController {
    constructor(
        private readonly createNegotiationCouponUseCase: CreateNegotiationCouponUseCase,
        private readonly updateNegotiationCouponUseCase: UpdateNegotiationCouponUseCase,
        private readonly getNegotiationCouponUseCase: GetNegotiationCouponUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post(':negotiationId/coupons')
    @ApiOperation({
        summary: 'Create negotiation coupon',
        description: 'Authenticated seller creates a discount coupon for a negotiation with a custom final price'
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
    @ApiStandardErrors()
    @ApiValidationErrors([
        'negotiationId should not be empty',
        'finalPrice must be a positive number',
        'Negotiation ID in URL must match negotiation ID in request body'
    ])
    @ApiError(403, 'Not authorized to create coupon for this negotiation')
    @ApiError(404, 'Negotiation not found')
    @ApiError(409, 'Cannot create coupon for inactive negotiation or invalid price', 'Business rule violation')
    async createNegotiationCoupon(
        @Param('negotiationId') negotiationId: string,
        @Body() request: CreateNegotiationCouponRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<CreateNegotiationCouponResponse> {
        try {
            const logger = req.logger || this.logger;
            const sellerId = String(user.id);

            logger.info('Create negotiation coupon request received', {
                negotiationId,
                sellerId,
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

            // Create command with authenticated user ID
            const command = new CreateNegotiationCouponCommand(
                request.negotiationId,
                sellerId,
                request.finalPrice
            );

            // Execute use case
            const result = await this.createNegotiationCouponUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Create negotiation coupon failed', {
                    error: result.error,
                    negotiationId,
                    sellerId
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

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    negotiationId,
                    sellerId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in create negotiation coupon endpoint', error as Error, {
                negotiationId,
                sellerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while creating negotiation coupon',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':negotiationId/coupons')
    @ApiOperation({
        summary: 'Get negotiation coupon',
        description: 'Retrieve coupon details for a specific negotiation (participants only)'
    })
    @ApiParam({
        name: 'negotiationId',
        description: 'ID of the negotiation',
        example: 'nego_123'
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
    @ApiStandardErrors()
    @ApiValidationErrors([
        'Negotiation ID is required'
    ])
    @ApiError(403, 'Not authorized to view coupon for this negotiation')
    @ApiError(404, 'Negotiation not found')
    async getNegotiationCoupon(
        @Param('negotiationId') negotiationId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<NegotiationCouponResponse | null> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            logger.info('Get negotiation coupon request received', {
                negotiationId,
                userId
            });

            // Validate parameters
            if (!negotiationId || negotiationId.trim().length === 0) {
                throw new HttpException('Negotiation ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query with authenticated user ID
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

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    negotiationId,
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get negotiation coupon endpoint', error as Error, {
                negotiationId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving negotiation coupon',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Put(':negotiationId/coupons/:couponId')
    @ApiOperation({
        summary: 'Update negotiation coupon',
        description: 'Authenticated seller updates an existing coupon with new price or expiration date'
    })
    @ApiParam({
        name: 'negotiationId',
        description: 'ID of the negotiation',
        example: 'nego_123'
    })
    @ApiParam({
        name: 'couponId',
        description: 'ID of the coupon to update',
        example: 'coupon_456'
    })
    @ApiBody({ type: UpdateNegotiationCouponRequest })
    @ApiResponse({
        status: 200,
        description: 'Coupon updated successfully',
        type: UpdateNegotiationCouponResponse
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'Negotiation ID is required',
        'Coupon ID is required',
        'finalPrice must be a positive number',
        'expiresAt must be a valid future date'
    ])
    @ApiError(403, 'Not authorized to update this coupon')
    @ApiError(404, 'Coupon or negotiation not found')
    @ApiError(409, 'Cannot update used coupon or invalid business rule', 'Business rule violation')
    async updateNegotiationCoupon(
        @Param('negotiationId') negotiationId: string,
        @Param('couponId') couponId: string,
        @Body() request: UpdateNegotiationCouponRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<UpdateNegotiationCouponResponse> {
        try {
            const logger = req.logger || this.logger;
            const sellerId = String(user.id);

            logger.info('Update negotiation coupon request received', {
                negotiationId,
                couponId,
                sellerId,
                finalPrice: request.finalPrice,
                expiresAt: request.expiresAt,
                hasReason: !!request.reason
            });

            // Validate parameters
            if (!negotiationId || negotiationId.trim().length === 0) {
                throw new HttpException('Negotiation ID is required', HttpStatus.BAD_REQUEST);
            }

            if (!couponId || couponId.trim().length === 0) {
                throw new HttpException('Coupon ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create command with authenticated user ID
            const command = new UpdateNegotiationCouponCommand(
                couponId,
                sellerId,
                request.finalPrice,
                request.expiresAtDate, // Use the converted Date object
                request.reason
            );

            // Execute use case
            const result = await this.updateNegotiationCouponUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Update negotiation coupon failed', {
                    error: result.error,
                    negotiationId,
                    couponId,
                    sellerId
                });

                // Map business errors to appropriate HTTP status
                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('Not authorized')) {
                    throw new HttpException(result.error, HttpStatus.FORBIDDEN);
                }
                if (result.error.includes('Cannot update') ||
                    result.error.includes('used coupon') ||
                    result.error.includes('invalid') ||
                    result.error.includes('greater than')) {
                    throw new HttpException(result.error, HttpStatus.CONFLICT);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Negotiation coupon updated successfully', {
                couponId: result.value.couponId,
                negotiationId: result.value.negotiationId,
                version: result.value.version,
                finalPrice: result.value.finalPrice
            });

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    negotiationId,
                    couponId,
                    sellerId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in update negotiation coupon endpoint', error as Error, {
                negotiationId,
                couponId,
                sellerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while updating negotiation coupon',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}