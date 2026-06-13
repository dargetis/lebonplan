import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    Query,
    HttpCode,
    HttpStatus,
    HttpException,
    Req,
    Res,
    Inject
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBody,
    ApiParam,
    ApiQuery,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { CommandValidationError, QueryValidationError } from '../../domain/errors/domain.error';
import { EscrowRepository } from '../../application/ports/escrow.repository';
import { ESCROW_REPOSITORY } from '../../application/common/injection-tokens';

import { CreateOrderFromCartUseCase } from '../../application/use-cases/orders/commands/create-order-from-cart.usecase';
import { CreateOrderFromCartCommand } from '../../application/use-cases/orders/commands/create-order-from-cart.command';
import { StartPaymentRequestUseCase } from '../../application/use-cases/orders/commands/start-payment-request.usecase';
import { StartPaymentRequestCommand } from '../../application/use-cases/orders/commands/start-payment-request.command';
import { ConfirmDeliveryUseCase } from '../../application/use-cases/orders/commands/confirm-delivery.usecase';
import { ConfirmDeliveryCommand } from '../../application/use-cases/orders/commands/confirm-delivery.command';
import { GetOrderUseCase } from '../../application/use-cases/orders/queries/get-order.usecase';
import { GetOrderQuery } from '../../application/use-cases/orders/queries/get-order.query';
import { GetMyOrdersUseCase } from '../../application/use-cases/orders/queries/get-my-orders.usecase';
import { GetMyOrdersQuery } from '../../application/use-cases/orders/queries/get-my-orders.query';
import { GetMySalesUseCase } from '../../application/use-cases/orders/queries/get-my-sales.usecase';
import { GetMySalesQuery } from '../../application/use-cases/orders/queries/get-my-sales.query';
import { GetSaleByOrderUseCase } from '../../application/use-cases/orders/queries/get-sale-by-order.usecase';
import { GetSaleByOrderQuery } from '../../application/use-cases/orders/queries/get-sale-by-order.query';

import { CreateOrderFromCartRequest } from '../dto/requests/create-order-from-cart.request';
import { StartPaymentRequestDto } from '../dto/requests/start-payment-request';
import { CreateOrderFromCartResponse } from '../dto/responses/order.response';
import {
    ApiErrorResponse,
    ApiStandardErrors,
    ApiError,
    ApiValidationErrors,
    ApiErrorWithDetails
} from '../dto/responses/common.response';
import type { Response } from 'express';

@ApiTags('Orders')
@ApiBearerAuth('access-token')
@Controller('orders')
export class OrderController {
    constructor(
        private readonly createOrderFromCartUseCase: CreateOrderFromCartUseCase,
        private readonly startPaymentRequestUseCase: StartPaymentRequestUseCase,
        private readonly confirmDeliveryUseCase: ConfirmDeliveryUseCase,
        private readonly getOrderUseCase: GetOrderUseCase,
        private readonly getMyOrdersUseCase: GetMyOrdersUseCase,
        private readonly getMySalesUseCase: GetMySalesUseCase,
        private readonly getSaleByOrderUseCase: GetSaleByOrderUseCase,
        private readonly logger: LoggerService,
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository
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
    @ApiStandardErrors()
    @ApiValidationErrors([
        'buyerPhone must be a valid phone number',
        'relayPointId should not be empty when fulfillmentMode is LOGISTICS'
    ])
    @ApiError(404, 'Cart not found')
    @ApiError(400, 'Cannot create order from empty cart', 'Empty cart')
    @ApiError(409, 'Business rule violation', 'Order creation conflict')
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
                fulfillmentMode: request.fulfillmentMode,
                relayPointId: request.relayPointId
            });

            const hasLogisticsPayload =
                Boolean(request.relayPointId) ||
                Boolean(request.buyerAddressId) ||
                Boolean(request.calculatedRoutesId) ||
                Boolean(request.selectedRoutes?.length);
            const fulfillmentMode =
                request.fulfillmentMode ??
                (hasLogisticsPayload ? 'LOGISTICS' : 'MANUAL');

            // Create command with authenticated user ID and email
            const command = new CreateOrderFromCartCommand(
                buyerId,
                request.payWithWalletOnly ? (request.buyerPhone?.trim() ?? '') : (request.buyerPhone ?? ''),
                user.email, // Email depuis AuthPayload
                fulfillmentMode,
                request.relayPointId ?? null,
                request.buyerAddressId ?? null,
                request.calculatedRoutesId ?? null,
                request.selectedRoutes ?? []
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

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    buyerId: String(user.id),
                    buyerPhone: request.buyerPhone
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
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

    @Post(':orderId/start-payment')
    @ApiOperation({
        summary: 'Start payment request for order',
        description: 'Initiate payment process for a specific order (synchronous response with payment URL/instructions)'
    })
    @ApiParam({
        name: 'orderId',
        description: 'Order ID to start payment for',
        example: 'order_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Payment request initiated successfully'
    })
    @ApiStandardErrors()
    @ApiError(403, 'Not authorized to pay for this order')
    @ApiError(404, 'Order not found')
    @ApiError(409, 'Cannot start payment for order in current status', 'Order status conflict')
    @ApiError(422, 'Payment business error (e.g., insufficient balance, invalid account)', 'Unprocessable payment request')
    @HttpCode(HttpStatus.OK)
    async startPaymentRequest(
        @Param('orderId') orderId: string,
        @Body() request: StartPaymentRequestDto,
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Res({ passthrough: true }) res: Response,
    ) {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Start payment request received', {
                orderId,
                buyerId
            });

            const paymentCommand = new StartPaymentRequestCommand(
                orderId,
                buyerId,
                request?.paymentPhone,
                request?.paymentMethod,
                request?.walletAmountToApplyInCents,
            );
            const result = await this.startPaymentRequestUseCase.execute(paymentCommand, logger);

            if (result.isFailure) {
                logger.warn('Start payment request failed', {
                    error: result.error,
                    orderId,
                    buyerId
                });

                if (typeof result.error === 'string') {
                    throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
                }

                this.applyTransportHeaders(res, result.error.error);
                throw new HttpException(result.error, result.error.error.statusCode);
            }

            logger.info('Payment request started successfully', {
                orderId,
                paymentRequestId: result.value.data.paymentRequestId,
                provider: result.value.data.provider,
                hasUrl: !!result.value.data.paymentUrl
            });

            const lastSnapshot = result.value.trace[result.value.trace.length - 1];
            if (lastSnapshot) {
                this.applyTransportHeaders(res, lastSnapshot);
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
                    orderId,
                    buyerId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in start payment request endpoint', error as Error, {
                orderId,
                buyerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while starting payment request',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Post(':orderId/confirm-delivery')
    @ApiOperation({
        summary: 'Confirm delivery for a manual order',
        description: 'Allows the buyer to confirm a manual handoff after payment confirmation'
    })
    @ApiParam({
        name: 'orderId',
        description: 'Order ID to confirm delivery for',
        example: 'order_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Delivery confirmed successfully'
    })
    @ApiStandardErrors()
    @ApiError(403, 'Not authorized to confirm delivery for this order')
    @ApiError(404, 'Order not found')
    @HttpCode(HttpStatus.OK)
    async confirmDelivery(
        @Param('orderId') orderId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Confirm delivery request received', {
                orderId,
                buyerId
            });

            const command = new ConfirmDeliveryCommand(orderId, buyerId);
            const result = await this.confirmDeliveryUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Confirm delivery failed', {
                    error: result.error,
                    orderId,
                    buyerId,
                });

                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('Not authorized')) {
                    throw new HttpException(result.error, HttpStatus.FORBIDDEN);
                }

                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            return result.value;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in confirm delivery endpoint', error as Error, {
                orderId,
                buyerId: String(user.id),
            });

            throw new HttpException(
                'An unexpected error occurred while confirming delivery',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get('sales')
    @ApiOperation({
        summary: 'Get my sales',
        description: 'Retrieve all sales for the authenticated seller with pagination'
    })
    @ApiQuery({
        name: 'limit',
        description: 'Number of sales per page (1-50)',
        example: 20,
        required: false
    })
    @ApiQuery({
        name: 'offset',
        description: 'Number of sales to skip',
        example: 0,
        required: false
    })
    @ApiQuery({
        name: 'status',
        description: 'Filter by order status',
        example: 'PAYMENT_CONFIRMED',
        required: false,
        isArray: true
    })
    @ApiResponse({
        status: 200,
        description: 'Sales retrieved successfully'
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'Limit must be between 1 and 50',
        'Offset must be 0 or positive'
    ])
    async getMySales(
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Query('limit') limit?: string,
        @Query('offset') offset?: string,
        @Query('status') status?: string | string[]
    ) {
        try {
            const logger = req.logger || this.logger;
            const sellerId = String(user.id);

            const parsedLimit = limit ? parseInt(limit, 10) : 20;
            const parsedOffset = offset ? parseInt(offset, 10) : 0;

            if (parsedLimit < 1 || parsedLimit > 50) {
                throw new HttpException('Limit must be between 1 and 50', HttpStatus.BAD_REQUEST);
            }

            if (parsedOffset < 0) {
                throw new HttpException('Offset must be 0 or positive', HttpStatus.BAD_REQUEST);
            }

            // Handle status filter
            let statusFilter: string[] | undefined;
            if (status) {
                statusFilter = Array.isArray(status) ? status : [status];
            }

            logger.info('Get my sales request received', {
                sellerId,
                limit: parsedLimit,
                offset: parsedOffset,
                statusFilter
            });

            const query = new GetMySalesQuery(sellerId, statusFilter, parsedLimit, parsedOffset);
            const result = await this.getMySalesUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get my sales failed', {
                    error: result.error,
                    sellerId
                });

                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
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
                    sellerId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get my sales endpoint', error as Error, {
                sellerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving sales',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get('sales/by-order/:orderId')
    @ApiOperation({
        summary: 'Get sale by order ID',
        description: 'Retrieve the sale details for a specific order (seller only)'
    })
    @ApiParam({
        name: 'orderId',
        description: 'Order ID',
        example: 'order_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Sale retrieved successfully'
    })
    @ApiStandardErrors()
    @ApiError(404, 'Sale not found for this order and seller')
    async getSaleByOrder(
        @Param('orderId') orderId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        try {
            const logger = req.logger || this.logger;
            const sellerId = String(user.id);

            logger.info('Get sale by order request received', { orderId, sellerId });

            const query = new GetSaleByOrderQuery(sellerId, orderId);
            const result = await this.getSaleByOrderUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get sale by order failed', { error: result.error, orderId, sellerId });
                throw new HttpException(result.error, HttpStatus.NOT_FOUND);
            }

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get sale by order endpoint', error as Error, {
                orderId,
                sellerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving the sale',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':orderId/escrows')
    @ApiOperation({
        summary: 'Get escrow statuses for an order (buyer side)',
        description: 'Returns lightweight escrow info per seller for a buyer\'s order — used to display dispute/review states'
    })
    @ApiParam({ name: 'orderId', description: 'Order ID', type: String })
    @ApiResponse({ status: 200, description: 'Escrow statuses retrieved' })
    async getOrderEscrows(
        @Param('orderId') orderId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const buyerId = String(user.id);
        const escrows = await this.escrowRepository.findByOrderId(orderId);
        if (escrows.length > 0 && escrows[0].buyerId !== buyerId) {
            throw new HttpException('Access denied', HttpStatus.FORBIDDEN);
        }
        return escrows.map(e => ({
            escrowId: e.id,
            sellerId: e.sellerId,
            status: e.status,
            amountInFCFA: e.amountInFCFA,
            disputeRefundAmount: e.disputeRefundAmount ?? null,
        }));
    }

    @Get(':orderId')
    @ApiOperation({
        summary: 'Get order by ID',
        description: 'Retrieve a specific order by ID (only for the order owner)'
    })
    @ApiParam({
        name: 'orderId',
        description: 'Order ID',
        example: 'order_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Order retrieved successfully'
    })
    @ApiStandardErrors()
    @ApiError(403, 'Not authorized to view this order')
    @ApiError(404, 'Order not found')
    async getOrder(
        @Param('orderId') orderId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            logger.info('Get order request received', {
                orderId,
                userId
            });

            const query = new GetOrderQuery(orderId, userId);
            const result = await this.getOrderUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get order failed', {
                    error: result.error,
                    orderId,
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
                    orderId,
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get order endpoint', error as Error, {
                orderId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving order',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get()
    @ApiOperation({
        summary: 'Get my orders',
        description: 'Retrieve all orders for the authenticated user with pagination'
    })
    @ApiQuery({
        name: 'limit',
        description: 'Number of orders per page (1-50)',
        example: 20,
        required: false
    })
    @ApiQuery({
        name: 'offset',
        description: 'Number of orders to skip',
        example: 0,
        required: false
    })
    @ApiResponse({
        status: 200,
        description: 'Orders retrieved successfully'
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'Limit must be between 1 and 50',
        'Offset must be 0 or positive'
    ])
    async getMyOrders(
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Query('limit') limit?: string,
        @Query('offset') offset?: string
    ) {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            const parsedLimit = limit ? parseInt(limit, 10) : 20;
            const parsedOffset = offset ? parseInt(offset, 10) : 0;

            if (parsedLimit < 1 || parsedLimit > 50) {
                throw new HttpException('Limit must be between 1 and 50', HttpStatus.BAD_REQUEST);
            }

            if (parsedOffset < 0) {
                throw new HttpException('Offset must be 0 or positive', HttpStatus.BAD_REQUEST);
            }

            logger.info('Get my orders request received', {
                buyerId,
                limit: parsedLimit,
                offset: parsedOffset
            });

            const query = new GetMyOrdersQuery(buyerId, parsedLimit, parsedOffset);
            const result = await this.getMyOrdersUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get my orders failed', {
                    error: result.error,
                    buyerId
                });

                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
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
            logger.error('Unexpected error in get my orders endpoint', error as Error, {
                buyerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving orders',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Expose a compact summary in HTTP headers while keeping the full transport
     * trace inside the response body. This gives the frontend a quick signal
     * without losing the detailed upstream breakdown.
     */
    private applyTransportHeaders(res: Response, snapshot: { statusCode: number; correlationId?: string; node: { component: string; role: string } }): void {
        if (snapshot.correlationId) {
            res.setHeader('x-correlation-id', snapshot.correlationId);
        }
        res.setHeader('x-response-origin-service', snapshot.node.component);
        res.setHeader('x-response-origin-layer', snapshot.node.role);
        res.setHeader('x-response-origin-status', String(snapshot.statusCode));
    }
}
