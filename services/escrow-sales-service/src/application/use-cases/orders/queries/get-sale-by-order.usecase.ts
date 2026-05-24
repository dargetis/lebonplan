import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetSaleByOrderQuery } from './get-sale-by-order.query';
import { OrderRepository } from '../../../ports/order.repository';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { ORDER_REPOSITORY, ESCROW_REPOSITORY } from '../../../common/injection-tokens';
import { SalesSummaryResponse } from './get-my-sales.usecase';

@Injectable()
export class GetSaleByOrderUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetSaleByOrderQuery): Promise<Result<SalesSummaryResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetSaleByOrderUseCase', {
            sellerId: query.sellerId,
            orderId: query.orderId
        });

        try {
            const escrow = await this.escrowRepository.findByOrderAndSeller(query.orderId, query.sellerId);

            if (!escrow) {
                return Result.failure('Sale not found for this order and seller');
            }

            const order = await this.orderRepository.findById(escrow.orderId);

            if (!order) {
                return Result.failure('Order not found');
            }

            const sellerItems = order.items.filter((item: any) => item.sellerId === query.sellerId);

            const sale: SalesSummaryResponse = {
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
                    items: sellerItems.map((item: any) => ({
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
                    })),
                    createdAt: order.createdAt,
                    updatedAt: order.updatedAt
                }
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetSaleByOrderUseCase', true, duration, {
                sellerId: query.sellerId,
                orderId: query.orderId
            });

            return Result.success(sale);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetSaleByOrderUseCase', false, duration);
            this.logger.error('Unexpected error in GetSaleByOrderUseCase', error as Error, {
                sellerId: query.sellerId,
                orderId: query.orderId
            });
            return Result.failure('An unexpected error occurred while retrieving the sale');
        }
    }
}
