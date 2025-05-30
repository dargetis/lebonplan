import {
    Controller,
    Post,
    Get,
    Delete,
    Body,
    Param,
    Query,
    HttpStatus,
    HttpException,
    UseGuards,
    Req
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiParam,
    ApiQuery,
    ApiBearerAuth,
    ApiBody
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';

import { AddToCartUseCase } from '../../application/use-cases/commands/add-to-cart.usecase';
import { GetCartUseCase } from '../../application/use-cases/queries/get-cart.usecase';
import { RemoveCartItemUseCase } from '../../application/use-cases/commands/remove-cart-item.usecase';
import { AddToCartCommand } from '../../application/use-cases/commands/add-to-cart.command';
import { GetCartQuery } from '../../application/use-cases/queries/get-cart.query';
import { RemoveCartItemCommand } from '../../application/use-cases/commands/remove-cart-item.command';

import { AddToCartRequest } from '../dto/requests/add-to-cart.request';
import {
    AddToCartResponse,
    GetCartResponse
} from '../dto/responses/cart.response';
import { RemoveCartItemResponse } from '../dto/responses/remove-cart-item.response';
import { ApiErrorResponse } from '../dto/responses/common.response';

@ApiTags('Carts')
@Controller('api/v1/carts')
export class CartController {
    constructor(
        private readonly addToCartUseCase: AddToCartUseCase,
        private readonly getCartUseCase: GetCartUseCase,
        private readonly removeCartItemUseCase: RemoveCartItemUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post('add')
    @ApiOperation({
        summary: 'Add item to cart',
        description: 'Add an announce item to the buyer\'s cart with optional coupon'
    })
    @ApiBody({ type: AddToCartRequest })
    @ApiResponse({
        status: 201,
        description: 'Item successfully added to cart',
        type: AddToCartResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Bad request - validation errors',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Announce not found or not available',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 409,
        description: 'Business rule violation (e.g., cart limit exceeded)',
        type: ApiErrorResponse
    })
    async addToCart(
        @Body() request: AddToCartRequest,
        @Req() req: any
    ): Promise<AddToCartResponse> {
        try {
            // Utiliser le logger de la requête avec correlation ID
            const logger = req.logger || this.logger;

            logger.info('Cart add request received', {
                buyerId: request.buyerId,
                announceId: request.announceId,
                quantity: request.quantity,
                hasCoupon: !!request.couponId
            });

            // Create command from request
            const command = new AddToCartCommand(
                request.buyerId,
                request.announceId,
                request.quantity || 1,
                request.couponId
            );

            // Execute use case avec le logger de la requête
            const result = await this.addToCartUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Add to cart failed', {
                    error: result.error,
                    buyerId: request.buyerId,
                    announceId: request.announceId
                });

                // Map business errors to appropriate HTTP status
                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('limit') || result.error.includes('cannot')) {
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

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in add to cart endpoint', error as Error, {
                buyerId: request.buyerId,
                announceId: request.announceId
            });

            throw new HttpException(
                'An unexpected error occurred while adding item to cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':buyerId')
    @ApiOperation({
        summary: 'Get buyer cart',
        description: 'Retrieve the cart contents for a specific buyer'
    })
    @ApiParam({
        name: 'buyerId',
        description: 'ID of the buyer',
        example: 'user_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Cart retrieved successfully',
        type: GetCartResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid buyer ID',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Buyer not found',
        type: ApiErrorResponse
    })
    async getCart(
        @Param('buyerId') buyerId: string,
        @Req() req: any
    ): Promise<GetCartResponse> {
        try {
            // Set logger context from middleware
            if (req.logger) {
                this.logger.setCorrelationId(req.correlationId);
            }

            this.logger.info('Get cart request received', { buyerId });

            // Validate buyerId
            if (!buyerId || buyerId.trim().length === 0) {
                throw new HttpException('Buyer ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query
            const query = new GetCartQuery(buyerId);

            // Execute use case
            const result = await this.getCartUseCase.execute(query);

            if (result.isFailure) {
                this.logger.warn('Get cart failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    buyerId
                });

                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            this.logger.info('Cart retrieved successfully', {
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

            this.logger.error('Unexpected error in get cart endpoint', error as Error, {
                buyerId
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Delete('items/:announceId/buyer/:buyerId')
    @ApiOperation({
        summary: 'Remove item from cart',
        description: 'Remove a specific item from the buyer\'s cart'
    })
    @ApiParam({
        name: 'announceId',
        description: 'ID of the announce to remove',
        example: 'announce_456'
    })
    @ApiParam({
        name: 'buyerId',
        description: 'ID of the buyer',
        example: 'user_123'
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
    @ApiResponse({
        status: 400,
        description: 'Invalid parameters',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Cart or item not found',
        type: ApiErrorResponse
    })
    async removeCartItem(
        @Param('announceId') announceId: string,
        @Param('buyerId') buyerId: string,
        @Req() req: any,
        @Query('couponId') couponId?: string
    ): Promise<RemoveCartItemResponse> {
        try {
            const logger = req.logger || this.logger;

            logger.info('Remove cart item request received', {
                buyerId,
                announceId,
                couponId
            });

            // Validate parameters
            if (!announceId || announceId.trim().length === 0) {
                throw new HttpException('Announce ID is required', HttpStatus.BAD_REQUEST);
            }

            if (!buyerId || buyerId.trim().length === 0) {
                throw new HttpException('Buyer ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create command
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

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in remove cart item endpoint', error as Error, {
                buyerId,
                announceId,
                couponId
            });

            throw new HttpException(
                'An unexpected error occurred while removing item from cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Post(':buyerId/clear')
    @ApiOperation({
        summary: 'Clear cart',
        description: 'Remove all items from the buyer\'s cart'
    })
    @ApiParam({
        name: 'buyerId',
        description: 'ID of the buyer',
        example: 'user_123'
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
    @ApiResponse({
        status: 400,
        description: 'Invalid buyer ID',
        type: ApiErrorResponse
    })
    async clearCart(
        @Param('buyerId') buyerId: string,
        @Req() req: any
    ): Promise<{ message: string; cartId?: string }> {
        try {
            // Set logger context from middleware
            if (req.logger) {
                this.logger.setCorrelationId(req.correlationId);
            }

            this.logger.info('Clear cart request received', { buyerId });

            // TODO: Implement ClearCartUseCase
            // Pour l'instant, placeholder
            this.logger.info('Cart cleared (placeholder)', { buyerId });

            return {
                message: 'Cart cleared successfully (placeholder)',
                cartId: undefined
            };

        } catch (error) {
            this.logger.error('Unexpected error in clear cart endpoint', error as Error, {
                buyerId
            });

            throw new HttpException(
                'An unexpected error occurred while clearing cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}