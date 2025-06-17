import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetMyOrdersQuery } from './get-my-orders.query';
import { OrderRepository } from '../../../ports/order.repository';

import { ORDER_REPOSITORY } from '../../../common/injection-tokens';

export interface OrderSummaryResponse {
    orderId: string;
    status: string;
    totalAmount: number;
    totalAmountInFCFA: number;
    totalItems: number;
    uniqueSellers: string[];
    sellerItemsCount: Record<string, number>;
    createdAt: Date;
    updatedAt: Date;
}

export interface GetMyOrdersResponse {
    orders: OrderSummaryResponse[];
    pagination: {
        total: number;
        limit: number;
        offset: number;
        hasMore: boolean;
    };
}

@Injectable()
export class GetMyOrdersUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetMyOrdersQuery): Promise<Result<GetMyOrdersResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetMyOrdersUseCase', {
            buyerId: query.buyerId,
            limit: query.limit,
            offset: query.offset
        });

        try {
            // 1. Récupérer toutes les commandes de l'utilisateur
            const allOrders = await this.orderRepository.findByBuyerId(query.buyerId);

            // 2. Appliquer la pagination
            const total = allOrders.length;
            const paginatedOrders = allOrders.slice(query.offset, query.offset + query.limit);
            const hasMore = query.offset + query.limit < total;

            // 3. Mapper vers les réponses summary
            const orders: OrderSummaryResponse[] = paginatedOrders.map(order => {
                const sellerItemsCount: Record<string, number> = {};
                order.sellerItemsMap.forEach((items, sellerId) => {
                    sellerItemsCount[sellerId] = items.length;
                });

                return {
                    orderId: order.id,
                    status: order.status,
                    totalAmount: order.totalAmount,
                    totalAmountInFCFA: order.totalAmountInFCFA,
                    totalItems: order.totalItems,
                    uniqueSellers: order.uniqueSellers,
                    sellerItemsCount,
                    createdAt: order.createdAt,
                    updatedAt: order.updatedAt
                };
            });

            const response: GetMyOrdersResponse = {
                orders,
                pagination: {
                    total,
                    limit: query.limit,
                    offset: query.offset,
                    hasMore
                }
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetMyOrdersUseCase', true, duration, {
                buyerId: query.buyerId,
                orderCount: orders.length,
                total
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetMyOrdersUseCase', false, duration);

            this.logger.error('Unexpected error in GetMyOrdersUseCase', error as Error, {
                buyerId: query.buyerId
            });

            return Result.failure('An unexpected error occurred while retrieving orders');
        }
    }
}