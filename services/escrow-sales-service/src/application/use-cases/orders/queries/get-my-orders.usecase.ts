import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetMyOrdersQuery } from './get-my-orders.query';
import { OrderRepository } from '../../../ports/order.repository';
import { EscrowRepository } from '../../../ports/escrow.repository';

import { ORDER_REPOSITORY, ESCROW_REPOSITORY } from '../../../common/injection-tokens';

export interface OrderEscrowStatus {
    escrowId: string;
    sellerId: string;
    status: string;
}

export interface OrderSummaryResponse {
    orderId: string;
    status: string;
    fulfillmentMode: 'MANUAL' | 'LOGISTICS';
    totalAmount: number;
    totalAmountInFCFA: number;
    totalItems: number;
    uniqueSellers: string[];
    sellerItemsCount: Record<string, number>;
    escrowStatuses: OrderEscrowStatus[];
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
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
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
            // 1. Récupérer toutes les commandes de l'utilisateur + leurs escrows en parallèle
            const [allOrders, allEscrows] = await Promise.all([
                this.orderRepository.findByBuyerId(query.buyerId),
                this.escrowRepository.findByBuyerId(query.buyerId),
            ]);

            // Indexer les escrows par orderId
            const escrowsByOrderId = new Map<string, Array<{ escrowId: string; sellerId: string; status: string }>>();
            for (const escrow of allEscrows) {
                const list = escrowsByOrderId.get(escrow.orderId) ?? [];
                list.push({ escrowId: escrow.id, sellerId: escrow.sellerId, status: escrow.status });
                escrowsByOrderId.set(escrow.orderId, list);
            }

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
                    fulfillmentMode: order.fulfillmentMode,
                    totalAmount: order.totalAmount,
                    totalAmountInFCFA: order.totalAmountInFCFA,
                    totalItems: order.totalItems,
                    uniqueSellers: order.uniqueSellers,
                    sellerItemsCount,
                    escrowStatuses: escrowsByOrderId.get(order.id) ?? [],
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
