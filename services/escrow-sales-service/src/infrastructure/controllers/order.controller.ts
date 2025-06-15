import {
    Controller,
    Post,
    Body,
    HttpStatus,
    HttpException,
    Req
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBody,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';

import { CreateOrderFromCartUseCase } from '../../application/use-cases/orders/commands/create-order-from-cart.usecase';
import { CreateOrderFromCartCommand } from '../../application/use-cases/orders/commands/create-order-from-cart.command';

import { CreateOrderFromCartRequest } from '../dto/requests/create-order-from-cart.request';
import { CreateOrderFromCartResponse } from '../dto/responses/order.response';
import { ApiErrorResponse } from '../dto/responses/common.response';

@ApiTags('Orders')
@ApiBearerAuth('access-token')
@Controller('v1/orders')
export class OrderController {
    constructor(
        private readonly createOrderFromCartUseCase: CreateOrderFromCartUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post('from-cart')
    @ApiOperation({
        summary: 'Create order from cart',
        description: 'Create a new order from the authenticated buyer\'s cart items'
    })
    @ApiBody({ type: CreateOrderFromCartRequest })
    @ApiResponse({
        status: 201,
        description: 'Order created successfully',
        type: CreateOrderFromCartResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Bad request - validation errors or empty cart',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Cart not found',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 409,
        description: 'Business rule violation',
        type: ApiErrorResponse
    })
    async createOrderFromCart(
        @Body() request: CreateOrderFromCartRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<CreateOrderFromCartResponse> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Create order from cart request received', {
                buyerId,
                buyerPhone: request.buyerPhone,
                buyerEmail: user.email,
                relayPointId: request.relayPointId
            });

            // Create command with authenticated user ID and email
            const command = new CreateOrderFromCartCommand(
                buyerId,
                request.buyerPhone,
                user.email, // Email depuis AuthPayload
                request.relayPointId
            );

            // Execute use case
            const result = await this.createOrderFromCartUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Create order from cart failed', {
                    error: result.error,
                    buyerId,
                    buyerPhone: request.buyerPhone
                });

                // Map business errors to appropriate HTTP status
                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('empty cart') || result.error.includes('No valid items')) {
                    throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
                }
                if (result.error.includes('cannot') || result.error.includes('limit')) {
                    throw new HttpException(result.error, HttpStatus.CONFLICT);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Order created from cart successfully', {
                orderId: result.value.orderId,
                buyerId: result.value.buyerId,
                totalAmount: result.value.totalAmount,
                totalItems: result.value.totalItems,
                uniqueSellers: result.value.uniqueSellers.length
            });

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in create order from cart endpoint', error as Error, {
                buyerId: String(user.id),
                buyerPhone: request.buyerPhone
            });

            throw new HttpException(
                'An unexpected error occurred while creating order from cart',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}