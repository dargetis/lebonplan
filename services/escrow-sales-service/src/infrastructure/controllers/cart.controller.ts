import {
    Controller,
    Post,
    Get,
    Delete,
    Body,
    Param,
    Query,
    HttpStatus,
    HttpCode,
    HttpException,
    Req
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiParam,
    ApiQuery,
    ApiBody,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { CommandValidationError, QueryValidationError } from '../../domain/errors/domain.error';

import { AddToCartUseCase } from '../../application/use-cases/cart/commands/add-to-cart.usecase';
import { GetCartUseCase } from '../../application/use-cases/cart/queries/get-cart.usecase';
import { RemoveCartItemUseCase } from '../../application/use-cases/cart/commands/remove-cart-item.usecase';
import { ClearCartUseCase } from '../../application/use-cases/cart/commands/clear-cart.usecase';
import { AddToCartCommand } from '../../application/use-cases/cart/commands/add-to-cart.command';
import { GetCartQuery } from '../../application/use-cases/cart/queries/get-cart.query';
import { RemoveCartItemCommand } from '../../application/use-cases/cart/commands/remove-cart-item.command';
import { ClearCartCommand } from '../../application/use-cases/cart/commands/clear-cart.command';

import { AddToCartRequest } from '../dto/requests/add-to-cart.request';
import {
    AddToCartResponse,
    GetCartResponse
} from '../dto/responses/cart.response';
import { RemoveCartItemResponse } from '../dto/responses/remove-cart-item.response';
import {
    ApiErrorResponse,
    ApiStandardErrors,
    ApiError,
    ApiValidationErrors,
    ApiErrorWithDetails
} from '../dto/responses/common.response';

@ApiTags('Carts')
@ApiBearerAuth('access-token')
@Controller('carts')
export class CartController {
    constructor(
        private readonly addToCartUseCase: AddToCartUseCase,
        private readonly getCartUseCase: GetCartUseCase,
        private readonly removeCartItemUseCase: RemoveCartItemUseCase,
        private readonly clearCartUseCase: ClearCartUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post('items')
    @ApiOperation({
        summary: 'Add item to my cart',
        description: 'Add an announce item to the authenticated buyer\'s cart with optional coupon'
    })
    @ApiBody({ type: AddToCartRequest })
    @ApiResponse({
        status: 201,
        description: 'Item successfully added to cart',
        type: AddToCartResponse
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'announceId should not be empty',
        'quantity must be a positive number'
    ])
    @ApiError(404, 'Announce not found or not available')
    @ApiError(409, 'Cart limit exceeded', 'Business rule violation')
    async addToCart(
        @Body() request: AddToCartRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<AddToCartResponse> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Cart add request received', {
                buyerId,
                announceId: request.announceId,
                quantity: request.quantity,
                hasCoupon: !!request.couponId
            });

            // Create command with authenticated user ID
            const command = new AddToCartCommand(
                buyerId,
                request.announceId,
                request.quantity || 1,
                request.couponId
            );

            // Execute use case
            const result = await this.addToCartUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Add to cart failed', {
                    error: result.error,
                    buyerId,
                    announceId: request.announceId
                });

                // Map business errors to appropriate HTTP status
                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.toLowerCase().includes('limit') || result.error.toLowerCase().includes('cannot')) {
                    throw new HttpException(result.error, HttpStatus.CONFLICT);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Item added to cart successfully', {
                cartId: result.value.cartId,
                itemId: result.value.itemId,
                totalItems: result.value.totalItems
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
                    buyerId: String(user.id),
                    announceId: request.announceId
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in add to cart endpoint', error as Error, {
                buyerId: String(user.id),
                announceId: request.announceId
            });

            throw new HttpException(
                'An unexpected error occurred while adding item to cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get('my')
    @ApiOperation({
        summary: 'Get my cart',
        description: 'Retrieve the cart contents for the authenticated buyer'
    })
    @ApiResponse({
        status: 200,
        description: 'Cart retrieved successfully',
        type: GetCartResponse
    })
    @ApiStandardErrors()
    @ApiError(400, 'Failed to retrieve cart')
    async getMyCart(
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<GetCartResponse> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Get cart request received', { buyerId });

            // Create query with authenticated user ID
            const query = new GetCartQuery(buyerId);

            // Execute use case
            const result = await this.getCartUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get cart failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    buyerId
                });

                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Cart retrieved successfully', {
                cartId: result.value.cartId,
                buyerId: result.value.buyerId,
                itemCount: result.value.items.length,
                isEmpty: result.value.isEmpty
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
                    buyerId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get cart endpoint', error as Error, {
                buyerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Delete('items/:announceId')
    @ApiOperation({
        summary: 'Remove item from my cart',
        description: 'Remove a specific item from the authenticated buyer\'s cart'
    })
    @ApiParam({
        name: 'announceId',
        description: 'ID of the announce to remove',
        example: 'announce_456'
    })
    @ApiQuery({
        name: 'couponId',
        description: 'Coupon ID to identify specific item (optional)',
        example: 'coupon_789',
        required: false
    })
    @ApiResponse({
        status: 200,
        description: 'Item removed successfully',
        type: RemoveCartItemResponse
    })
    @ApiStandardErrors()
    @ApiError(400, 'Announce ID is required', 'Invalid parameters')
    @ApiError(404, 'Cart or item not found')
    async removeCartItem(
        @Param('announceId') announceId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Query('couponId') couponId?: string
    ): Promise<RemoveCartItemResponse> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Remove cart item request received', {
                buyerId,
                announceId,
                couponId
            });

            // Validate parameters
            if (!announceId || announceId.trim().length === 0) {
                throw new HttpException('Announce ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create command with authenticated user ID
            const command = new RemoveCartItemCommand(buyerId, announceId, couponId);

            // Execute use case
            const result = await this.removeCartItemUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Remove cart item failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    buyerId,
                    announceId,
                    couponId
                });

                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Cart item removed successfully', {
                cartId: result.value.cartId,
                removedItemId: result.value.removedItemId,
                announceId: result.value.announceId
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
                    buyerId: String(user.id),
                    announceId,
                    couponId
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in remove cart item endpoint', error as Error, {
                buyerId: String(user.id),
                announceId,
                couponId
            });

            throw new HttpException(
                'An unexpected error occurred while removing item from cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Post('clear')
    @HttpCode(200)
    @ApiOperation({
        summary: 'Clear my cart',
        description: 'Remove all items from the authenticated buyer\'s cart'
    })
    @ApiResponse({
        status: 200,
        description: 'Cart cleared successfully',
        schema: {
            type: 'object',
            properties: {
                message: { type: 'string', example: 'Cart cleared successfully' },
                cartId: { type: 'string', example: 'cart_123' }
            }
        }
    })
    @ApiStandardErrors()
    @ApiError(400, 'Failed to clear cart')
    async clearMyCart(
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<{ message: string; cartId?: string }> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Clear cart request received', { buyerId });

            const command = new ClearCartCommand(buyerId);
            const result = await this.clearCartUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Failed to clear cart', {
                    buyerId,
                    error: result.error
                });

                throw new HttpException(
                    result.error || 'Failed to clear cart',
                    HttpStatus.BAD_REQUEST
                );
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
                    buyerId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in clear cart endpoint', error as Error, {
                buyerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while clearing cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}