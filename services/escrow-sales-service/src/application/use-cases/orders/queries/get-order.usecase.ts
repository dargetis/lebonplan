import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetOrderQuery } from './get-order.query';
import { OrderRepository } from '../../../ports/order.repository';

import { ORDER_REPOSITORY } from '../../../common/injection-tokens';

export interface OrderItemResponse {
    itemId: string;
    announceId: string;
    sellerId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    unitPriceInFCFA: number;
    originalUnitPrice: number;
    originalUnitPriceInFCFA: number;
    totalPrice: number;
    totalPriceInFCFA: number;
    discountAmount: number;
    discountPercentage: number;
    hasCoupon: boolean;
    couponId?: string;
}

export interface GetOrderResponse {
    orderId: string;
    buyerId: string;
    status: string;
    totalAmount: number;
    totalAmountInFCFA: number;
    totalItems: number;
    uniqueSellers: string[];
    buyerPhone: string;
    buyerEmail: string;
    relayPointId: string;
    createdAt: Date;
    updatedAt: Date;
    items: OrderItemResponse[];
}

@Injectable()
export class GetOrderUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetOrderQuery): Promise<Result<GetOrderResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetOrderUseCase', {
            orderId: query.orderId,
            userId: query.userId
        });

        try {
            // 1. Récupérer la commande
            const order = await this.orderRepository.findById(query.orderId);

            if (!order) {
                this.logger.warn('Order not found', {
                    orderId: query.orderId,
                    userId: query.userId
                });
                return Result.failure('Order not found');
            }

            // 2. Vérifier l'autorisation (seul l'acheteur peut voir sa commande)
            if (order.buyerId !== query.userId) {
                this.logger.warn('User not authorized to view order', {
                    orderId: query.orderId,
                    userId: query.userId,
                    orderBuyerId: order.buyerId
                });
                return Result.failure('Not authorized to view this order');
            }

            // 3. Mapper vers la réponse
            const items: OrderItemResponse[] = order.items.map(item => ({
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
                discountPercentage: item.discountPercentage,
                hasCoupon: item.hasCoupon,
                couponId: item.couponId
            }));

            const response: GetOrderResponse = {
                orderId: order.id,
                buyerId: order.buyerId,
                status: order.status,
                totalAmount: order.totalAmount,
                totalAmountInFCFA: order.totalAmountInFCFA,
                totalItems: order.totalItems,
                uniqueSellers: order.uniqueSellers,
                buyerPhone: order.buyerPhone,
                buyerEmail: order.buyerEmail,
                relayPointId: order.relayPointId,
                createdAt: order.createdAt,
                updatedAt: order.updatedAt,
                items
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetOrderUseCase', true, duration, {
                orderId: query.orderId,
                itemCount: items.length
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetOrderUseCase', false, duration);

            this.logger.error('Unexpected error in GetOrderUseCase', error as Error, {
                orderId: query.orderId,
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving order');
        }
    }
}