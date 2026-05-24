import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetMySalesQuery } from './get-my-sales.query';
import { OrderRepository } from '../../../ports/order.repository';
import { EscrowRepository } from '../../../ports/escrow.repository';

import { ORDER_REPOSITORY, ESCROW_REPOSITORY } from '../../../common/injection-tokens';

export interface SellerOrderItem {
    itemId: string;
    announceId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    unitPriceInFCFA: number;
    totalPrice: number;
    totalPriceInFCFA: number;
    couponUsed?: boolean;
    discountAmount?: number;
    discountAmountInFCFA?: number;
}

export interface SalesSummaryResponse {
    sellerId: string;
    buyerId: string;
    totalAmountForSeller: number;
    totalAmountForSellerInFCFA: number;
    itemCount: number;
    saleDate: Date;
    orderId: string;
    escrowId: string;
    escrow: {
        id: string;
        amount: number;
        amountInFCFA: number;
        status: string;
        fundsLockedAt?: Date;
        underReviewAt?: Date;
        readyForSettlementAt?: Date;
        settlementStartedAt?: Date;
        settledAt?: Date;
        deliveryIds: string[];
        createdAt: Date;
        updatedAt: Date;
    };
    order: {
        id: string;
        buyerId: string;
        status: string;
        fulfillmentMode: 'MANUAL' | 'LOGISTICS';
        buyerPhone: string;
        buyerEmail: string;
        relayPointId: string | null;
        items: SellerOrderItem[];
        createdAt: Date;
        updatedAt: Date;
    };
}

export interface GetMySalesResponse {
    sales: SalesSummaryResponse[];
    total: number;
    hasMore: boolean;
}

@Injectable()
export class GetMySalesUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetMySalesQuery): Promise<Result<GetMySalesResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetMySalesUseCase', {
            sellerId: query.sellerId,
            statuses: query.statuses,
            limit: query.limit,
            offset: query.offset
        });

        try {
            // 1. Récupérer tous les escrows du vendeur (représentent ses ventes)
            const allEscrows = await this.escrowRepository.findBySellerId(query.sellerId);

            // 2. Filtrer par statut de commande si spécifié
            let filteredEscrows = allEscrows;
            if (query.statuses && query.statuses.length > 0) {
                const orders = await Promise.all(
                    allEscrows.map(escrow => this.orderRepository.findById(escrow.orderId))
                );
                
                filteredEscrows = allEscrows.filter((escrow, index) => {
                    const order = orders[index];
                    return order && query.statuses!.includes(order.status);
                });
            }

            // 3. Filtrer pour ne garder que les commandes payées (ventes réelles)
            const paidOrderStatuses = [
                'PAYMENT_CONFIRMED',
                'PARTIALLY_SHIPPED', 
                'PARTIALLY_DELIVERED',
                'FULLY_DELIVERED',
                'COMPLETED'
            ];

            const paidEscrows = await Promise.all(
                filteredEscrows.map(async (escrow) => {
                    const order = await this.orderRepository.findById(escrow.orderId);
                    return order && paidOrderStatuses.includes(order.status) ? { escrow, order } : null;
                })
            );

            const validSales = paidEscrows.filter(sale => sale !== null) as Array<{escrow: any, order: any}>;

            // 4. Trier par date de création décroissante (plus récent en premier)
            validSales.sort((a, b) => new Date(b.order.createdAt).getTime() - new Date(a.order.createdAt).getTime());

            // 5. Appliquer la pagination
            const total = validSales.length;
            const paginatedSales = validSales.slice(query.offset, query.offset + query.limit);
            const hasMore = query.offset + query.limit < total;

            // 6. Mapper vers les réponses sales
            const sales: SalesSummaryResponse[] = paginatedSales.map(({ escrow, order }) => {
                // Filtrer les items du vendeur uniquement
                const sellerItems = order.items.filter((item: any) => item.sellerId === query.sellerId);
                
                const mappedItems: SellerOrderItem[] = sellerItems.map((item: any) => ({
                    itemId: item.id,
                    announceId: item.announceId,
                    name: item.name,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    unitPriceInFCFA: item.unitPriceInFCFA,
                    totalPrice: item.totalPrice,
                    totalPriceInFCFA: item.totalPriceInFCFA,
                    couponUsed: !!item.couponId,
                    discountAmount: item.discountAmount,
                    discountAmountInFCFA: item.discountAmountInFCFA
                }));

                return {
                    sellerId: query.sellerId,
                    buyerId: order.buyerId,
                    totalAmountForSeller: escrow.amount,
                    totalAmountForSellerInFCFA: escrow.amountInFCFA,
                    itemCount: sellerItems.reduce((sum: number, item: any) => sum + item.quantity, 0),
                    saleDate: order.createdAt,
                    orderId: order.id,
                    escrowId: escrow.id,
                    escrow: {
                        id: escrow.id,
                        amount: escrow.amount,
                        amountInFCFA: escrow.amountInFCFA,
                        status: escrow.status,
                        fundsLockedAt: escrow.fundsLockedAt,
                        underReviewAt: escrow.underReviewAt,
                        readyForSettlementAt: escrow.readyForSettlementAt,
                        settlementStartedAt: escrow.settlementStartedAt,
                        settledAt: escrow.settledAt,
                        deliveryIds: escrow.deliveryIds,
                        createdAt: escrow.createdAt,
                        updatedAt: escrow.updatedAt
                    },
                    order: {
                        id: order.id,
                        buyerId: order.buyerId,
                        status: order.status,
                        fulfillmentMode: order.fulfillmentMode,
                        buyerPhone: order.buyerPhone,
                        buyerEmail: order.buyerEmail,
                        relayPointId: order.relayPointId,
                        items: mappedItems,
                        createdAt: order.createdAt,
                        updatedAt: order.updatedAt
                    }
                };
            });

            const response: GetMySalesResponse = {
                sales,
                total,
                hasMore
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetMySalesUseCase', true, duration, {
                sellerId: query.sellerId,
                salesCount: sales.length,
                total
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetMySalesUseCase', false, duration);

            this.logger.error('Unexpected error in GetMySalesUseCase', error as Error, {
                sellerId: query.sellerId
            });

            return Result.failure('An unexpected error occurred while retrieving sales');
        }
    }
}
