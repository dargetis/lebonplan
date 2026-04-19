import {
    Controller,
    Get,
    Query,
    Param,
    HttpStatus,
    HttpException,
    Req,
    Inject
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiQuery,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { QueryValidationError } from '../../domain/errors/domain.error';

import { OrderRepository } from '../../application/ports/order.repository';
import { EscrowRepository } from '../../application/ports/escrow.repository';
import { ORDER_REPOSITORY } from '../../application/common/injection-tokens';
import { ESCROW_REPOSITORY } from '../../application/common/injection-tokens';

import {
    ApiStandardErrors,
    ApiError,
    ApiValidationErrors
} from '../dto/responses/common.response';

@ApiTags('Orders Administration')
@ApiBearerAuth('access-token')
@Controller('admin/orders')
export class OrderAdminController {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly logger: LoggerService
    ) { }

    @Get()
    @ApiOperation({
        summary: 'Get all orders (admin only)',
        description: 'Retrieve all orders with pagination. Admin access only.'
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
    @ApiQuery({
        name: 'status',
        description: 'Filter by order status',
        example: 'PENDING',
        required: false
    })
    @ApiResponse({
        status: 200,
        description: 'Orders retrieved successfully'
    })
    @ApiStandardErrors()
    @ApiError(403, 'Forbidden - Admin access required')
    @ApiValidationErrors([
        'Limit must be between 1 and 50',
        'Offset must be 0 or positive'
    ])
    async getAllOrders(
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Query('limit') limit?: string,
        @Query('offset') offset?: string,
        @Query('status') status?: string
    ) {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            // Check if user is admin
            const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin');
            if (!isAdmin) {
                throw new HttpException('Admin access required to list all orders', HttpStatus.FORBIDDEN);
            }

            const parsedLimit = limit ? parseInt(limit, 10) : 20;
            const parsedOffset = offset ? parseInt(offset, 10) : 0;

            if (parsedLimit < 1 || parsedLimit > 50) {
                throw new HttpException('Limit must be between 1 and 50', HttpStatus.BAD_REQUEST);
            }

            if (parsedOffset < 0) {
                throw new HttpException('Offset must be 0 or positive', HttpStatus.BAD_REQUEST);
            }

            logger.info('Get all orders request received (admin)', {
                userId,
                limit: parsedLimit,
                offset: parsedOffset,
                status
            });

            const orders = await this.orderRepository.findAll(parsedLimit, parsedOffset, status);
            const total = await this.orderRepository.count(status);
            const hasMore = parsedOffset + parsedLimit < total;

            // Map to OrderSummaryResponse format
            const ordersSummary = orders.map(order => {
                const sellerItemsCount: Record<string, number> = {};
                const uniqueSellers = new Set<string>();

                order.items.forEach(item => {
                    uniqueSellers.add(item.sellerId);
                    sellerItemsCount[item.sellerId] = (sellerItemsCount[item.sellerId] || 0) + 1;
                });

                return {
                    orderId: order.id,
                    buyerId: order.buyerId,
                    status: order.status,
                    totalAmount: order.totalAmount,
                    totalAmountInFCFA: order.totalAmountInFCFA,
                    totalItems: order.items.length,
                    uniqueSellers: Array.from(uniqueSellers),
                    sellerItemsCount,
                    createdAt: order.createdAt,
                    updatedAt: order.updatedAt
                };
            });

            return {
                orders: ordersSummary,
                pagination: {
                    total,
                    limit: parsedLimit,
                    offset: parsedOffset,
                    hasMore
                }
            };

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            // Handle validation errors from command/query
            if (error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Query validation failed', {
                    error: error.message,
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get all orders endpoint (admin)', error as Error, {
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving all orders',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':orderId')
    @ApiOperation({
        summary: 'Get order details (admin only)',
        description: 'Retrieve a fully enriched order detail with items and escrow status per seller. Admin access only.'
    })
    @ApiResponse({
        status: 200,
        description: 'Order details retrieved successfully'
    })
    @ApiError(403, 'Forbidden - Admin access required')
    @ApiError(404, 'Order not found')
    async getOrderDetails(
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Param('orderId') orderId: string
    ) {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);
            const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin');

            if (!isAdmin) {
                throw new HttpException('Admin access required to view order details', HttpStatus.FORBIDDEN);
            }

            logger.info('Get order details request received (admin)', {
                userId,
                orderId,
            });

            const order = await this.orderRepository.findById(orderId);
            if (!order) {
                throw new HttpException(`Order ${orderId} not found`, HttpStatus.NOT_FOUND);
            }

            const escrows = await this.escrowRepository.findByOrderId(orderId);
            const sellerAmounts = order.totalAmountBySeller;

            const escrowsBySeller = escrows.map((escrow) => {
                const sellerItems = order.items.filter((item) => item.sellerId === escrow.sellerId);
                const sellerAmount = sellerAmounts.get(escrow.sellerId) ?? escrow.amount;

                return {
                    sellerId: escrow.sellerId,
                    escrowId: escrow.id,
                    itemCount: sellerItems.reduce((sum, item) => sum + item.quantity, 0),
                    totalAmountForSeller: sellerAmount,
                    totalAmountForSellerInFCFA: sellerAmount / 100,
                    escrow: {
                        id: escrow.id,
                        status: escrow.status,
                        amount: escrow.amount,
                        amountInFCFA: escrow.amountInFCFA,
                        shippingId: escrow.shippingId ?? null,
                        fundsLockedAt: escrow.fundsLockedAt ?? null,
                        underReviewAt: escrow.underReviewAt ?? null,
                        readyForSettlementAt: escrow.readyForSettlementAt ?? null,
                        settlementStartedAt: escrow.settlementStartedAt ?? null,
                        settledAt: escrow.settledAt ?? null,
                        createdAt: escrow.createdAt,
                        updatedAt: escrow.updatedAt,
                    },
                    items: sellerItems.map((item) => ({
                        itemId: item.id,
                        announceId: item.announceId,
                        sellerId: item.sellerId,
                        name: item.name,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        unitPriceInFCFA: item.unitPriceInFCFA,
                        originalUnitPrice: item.originalUnitPrice,
                        originalUnitPriceInFCFA: item.originalUnitPriceInFCFA,
                        totalPrice: item.totalPrice,
                        totalPriceInFCFA: item.totalPriceInFCFA,
                        discountAmount: item.discountAmount,
                        discountAmountInFCFA: item.discountAmountInFCFA,
                        couponId: item.couponId ?? null,
                        hasCoupon: !!item.couponId,
                    })),
                };
            });

            return {
                orderId: order.id,
                buyerId: order.buyerId,
                buyerPhone: order.buyerPhone,
                buyerEmail: order.buyerEmail,
                relayPointId: order.relayPointId,
                status: order.status,
                totalAmount: order.totalAmount,
                totalAmountInFCFA: order.totalAmountInFCFA,
                totalItems: order.totalItems,
                uniqueSellers: order.uniqueSellers,
                createdAt: order.createdAt,
                updatedAt: order.updatedAt,
                items: order.items.map((item) => ({
                    itemId: item.id,
                    announceId: item.announceId,
                    sellerId: item.sellerId,
                    name: item.name,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    unitPriceInFCFA: item.unitPriceInFCFA,
                    originalUnitPrice: item.originalUnitPrice,
                    originalUnitPriceInFCFA: item.originalUnitPriceInFCFA,
                    totalPrice: item.totalPrice,
                    totalPriceInFCFA: item.totalPriceInFCFA,
                    discountAmount: item.discountAmount,
                    discountAmountInFCFA: item.discountAmountInFCFA,
                    couponId: item.couponId ?? null,
                    hasCoupon: !!item.couponId,
                })),
                escrows: escrowsBySeller,
            };
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get order details endpoint (admin)', error as Error, {
                userId: String(user.id),
                orderId,
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving the order details',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}
