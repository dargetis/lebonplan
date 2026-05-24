import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { Order } from '../../../../domain/entities/order.entity';
import { OrderItem } from '../../../../domain/entities/order-item.entity';
import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { CreateOrderFromCartCommand } from './create-order-from-cart.command';
import { CartRepository } from '../../../ports/cart.repository';
import { OrderRepository } from '../../../ports/order.repository';
import { AnnounceService } from '../../../ports/announce.service';
import { LogisticsService } from '../../../ports/logistics.service';

// Import tokens
import {
    CART_REPOSITORY,
    ORDER_REPOSITORY,
    ANNOUNCE_SERVICE,
    LOGISTICS_SERVICE
} from '../../../common/injection-tokens';

export interface CreateOrderFromCartResponse {
    orderId: string;
    buyerId: string;
    fulfillmentMode: 'MANUAL' | 'LOGISTICS';
    totalAmount: number;
    totalAmountInFCFA: number;
    totalItems: number;
    uniqueSellers: string[];
    sellerItemsCount: Record<string, number>;
    status: string;
    message: string;
}

@Injectable()
export class CreateOrderFromCartUseCase {
    constructor(
        @Inject(CART_REPOSITORY) private readonly cartRepository: CartRepository,
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        @Inject(LOGISTICS_SERVICE) private readonly logisticsService: LogisticsService,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: CreateOrderFromCartCommand, requestLogger?: LoggerService): Promise<Result<CreateOrderFromCartResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('CreateOrderFromCartUseCase', {
            buyerId: command.buyerId,
            buyerPhone: command.buyerPhone,
            fulfillmentMode: command.fulfillmentMode,
            relayPointId: command.relayPointId,
            calculatedRoutesId: command.calculatedRoutesId
        });

        try {
            // 1. Récupérer le panier
            const cart = await this.cartRepository.findByBuyerId(command.buyerId);

            if (!cart) {
                logger.warn('Cart not found for buyer', {
                    buyerId: command.buyerId
                });
                return Result.failure('Cart not found');
            }

            if (cart.isEmpty) {
                logger.warn('Cannot create order from empty cart', {
                    buyerId: command.buyerId
                });
                return Result.failure('Cannot create order from empty cart');
            }

            // 2. Enrichir les items du panier avec les données d'annonces
            const enrichedCartItems = await this.enrichCartItemsWithAnnounceData(cart.items, logger);

            if (enrichedCartItems.length === 0) {
                logger.warn('No valid items found in cart after enrichment', {
                    buyerId: command.buyerId,
                    originalItemCount: cart.items.length
                });
                return Result.failure('No valid items found in cart');
            }

            const isLogisticsFulfillment = command.fulfillmentMode === 'LOGISTICS';
            const cleanRelayPointId = command.relayPointId?.trim() || null;
            const cleanBuyerAddressId = command.buyerAddressId?.trim() || null;
            const cleanCalculatedRoutesId = command.calculatedRoutesId?.trim() || null;
            const cleanSelectedRoutes = command.selectedRoutes ?? [];

            if (isLogisticsFulfillment) {
                if (!cleanRelayPointId || !cleanBuyerAddressId || !cleanCalculatedRoutesId || cleanSelectedRoutes.length === 0) {
                    return Result.failure('Logistics fulfillment requires relay point, buyer address and calculated routes');
                }
            }

            // 3. Calculer le coût logistique via Logistics Service si nécessaire
            let totalLogisticsCost = 0;
            if (isLogisticsFulfillment) {
                logger.info('Calculating logistics cost', {
                    calculatedRoutesId: cleanCalculatedRoutesId,
                    selectedRoutes: cleanSelectedRoutes
                });

                totalLogisticsCost = await this.logisticsService.calculateLogisticsCost(
                    cleanCalculatedRoutesId!,
                    cleanSelectedRoutes
                );

                logger.info('Logistics cost calculated', {
                    totalLogisticsCost,
                    totalLogisticsCostInFCFA: totalLogisticsCost / 100
                });
            }

            // 4. Créer la commande
            const orderId = uuidv4();

            // Assigner l'orderId aux items avant de créer l'Order
            const orderItems = enrichedCartItems.map(cartItem => {
                const orderItem = OrderItem.fromCartItem(cartItem);
                return orderItem.assignToOrder(orderId);
            });

            // Calculer itemsTotalAmount (prix des articles sans logistique)
            const itemsTotalAmount = orderItems.reduce((sum, item) => sum + item.totalPrice, 0);

            // Calculer totalAmount = itemsTotalAmount + totalLogisticsCost
            const totalAmount = itemsTotalAmount + totalLogisticsCost;

            const order = new Order(
                orderId,
                command.buyerId,
                totalAmount, // Total avec logistique
                command.buyerPhone,
                command.buyerEmail,
                command.fulfillmentMode,
                cleanRelayPointId,
                'PENDING',
                orderItems,
                undefined, // createdAt (sera défini par défaut)
                undefined, // updatedAt (sera défini par défaut)
                // ✅ NOUVEAUX CHAMPS
                cleanBuyerAddressId,
                cleanCalculatedRoutesId,
                JSON.stringify(cleanSelectedRoutes),
                itemsTotalAmount,
                totalLogisticsCost
            );

            // 4. Sauvegarder la commande
            const savedOrder = await this.orderRepository.save(order);

            // 5. Vider le panier (commande créée avec succès)
            const clearedCart = cart.clear();
            await this.cartRepository.save(clearedCart);

            // 6. Publier l'événement Kafka
            await this.publishOrderCreatedEvent(savedOrder, logger);

            // 7. Préparer la réponse
            const response: CreateOrderFromCartResponse = {
                orderId: savedOrder.id,
                buyerId: savedOrder.buyerId,
                fulfillmentMode: savedOrder.fulfillmentMode,
                totalAmount: savedOrder.totalAmount,
                totalAmountInFCFA: savedOrder.totalAmountInFCFA,
                totalItems: savedOrder.totalItems,
                uniqueSellers: savedOrder.uniqueSellers,
                sellerItemsCount: this.getSellerItemsCount(savedOrder),
                status: savedOrder.status,
                message: `Order created successfully with ${savedOrder.items.length} items from ${savedOrder.uniqueSellers.length} seller(s)`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('CreateOrderFromCartUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('CreateOrderFromCartUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in CreateOrderFromCartUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    buyerId: command.buyerId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in CreateOrderFromCartUseCase', error as Error);
            return Result.failure('An unexpected error occurred while creating order from cart');
        }
    }

    private async enrichCartItemsWithAnnounceData(cartItems: any[], logger: LoggerService): Promise<any[]> {
        const enrichedItems: any[] = [];

        for (const cartItem of cartItems) {
            try {
                // Récupérer les données de l'annonce
                const announceInfo = await this.announceService.getAnnounceById(cartItem.announceId);

                if (!announceInfo) {
                    logger.warn('Announce not found for cart item', {
                        cartItemId: cartItem.id,
                        announceId: cartItem.announceId
                    });
                    continue; // Skip cet item
                }

                if (!announceInfo.isAvailable) {
                    logger.warn('Announce no longer available for cart item', {
                        cartItemId: cartItem.id,
                        announceId: cartItem.announceId
                    });
                    continue; // Skip cet item
                }

                // Vérifier la quantité disponible
                if (cartItem.quantity > announceInfo.stockQuantity) {
                    logger.warn('Insufficient stock for cart item', {
                        cartItemId: cartItem.id,
                        announceId: cartItem.announceId,
                        requestedQuantity: cartItem.quantity,
                        availableStock: announceInfo.stockQuantity
                    });
                    continue; // Skip cet item
                }

                // Enrichir avec les données d'annonce
                const enrichedItem = {
                    ...cartItem,
                    sellerId: announceInfo.sellerId,
                    name: announceInfo.title,
                    announceTitle: announceInfo.title,
                    originalUnitPrice: cartItem.originalUnitPrice || announceInfo.price,
                    categoryId: announceInfo.categoryId,
                    priceDisplayMode: announceInfo.priceDisplayMode || 'without_commission',
                    pricingRefs: announceInfo.pricingRefs || [],
                };

                enrichedItems.push(enrichedItem);

                logger.debug('Cart item enriched with announce data', {
                    cartItemId: cartItem.id,
                    announceId: cartItem.announceId,
                    sellerId: announceInfo.sellerId
                });

            } catch (error) {
                logger.error('Error enriching cart item with announce data', error as Error, {
                    cartItemId: cartItem.id,
                    announceId: cartItem.announceId
                });
                // Continue avec les autres items
            }
        }

        return enrichedItems;
    }

    private getSellerItemsCount(order: Order): Record<string, number> {
        const sellerCounts: Record<string, number> = {};

        order.sellerItemsMap.forEach((items, sellerId) => {
            sellerCounts[sellerId] = items.length;
        });

        return sellerCounts;
    }

    private async publishOrderCreatedEvent(order: Order, logger: LoggerService): Promise<void> {
        try {
            const payload = {
                orderId: order.id,
                buyerId: order.buyerId,
                totalAmount: order.totalAmount,
                totalItems: order.totalItems,
                uniqueSellers: order.uniqueSellers,
                sellerAmounts: Object.fromEntries(order.totalAmountBySeller),
                status: order.status,
                buyerPhone: order.buyerPhone,
                buyerEmail: order.buyerEmail,
                relayPointId: order.relayPointId,
                fulfillmentMode: order.fulfillmentMode,
                items: order.items.map(item => ({
                    itemId: item.id,
                    announceId: item.announceId,
                    sellerId: item.sellerId,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    couponId: item.couponId
                }))
            };

            await this.kafkaProducer.sendOrderCreated(payload, logger.getCorrelationId());

            logger.info('Order created event published to Kafka', {
                orderId: order.id,
                topic: 'escrow.order.created'
            });
        } catch (error) {
            // Ne pas faire échouer le use case si l'événement Kafka échoue
            logger.error('Failed to publish order created event', error as Error, {
                orderId: order.id
            });
        }
    }
}
