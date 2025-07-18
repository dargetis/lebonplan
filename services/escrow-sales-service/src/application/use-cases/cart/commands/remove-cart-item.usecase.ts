import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { RemoveCartItemCommand } from './remove-cart-item.command';
import { CartRepository } from '../../../ports/cart.repository';
import { Cart } from '../../../../domain/entities/cart.entity';

// Import tokens
import { CART_REPOSITORY } from '../../../common/injection-tokens';

export interface RemoveCartItemResponse {
    cartId: string;
    removedItemId: string;
    announceId: string;
    totalItems: number;
    totalAmount: number;
    message: string;
}

@Injectable()
export class RemoveCartItemUseCase {
    constructor(
        @Inject(CART_REPOSITORY) private readonly cartRepository: CartRepository,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: RemoveCartItemCommand, requestLogger?: LoggerService): Promise<Result<RemoveCartItemResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('RemoveCartItemUseCase', {
            buyerId: command.buyerId,
            announceId: command.announceId,
            couponId: command.couponId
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

            // 2. Vérifier que l'item existe dans le panier (ignorer couponId - business rule)
            const existingItem = cart.items.find(item => item.announceId === command.announceId);

            if (!existingItem) {
                logger.warn('Item not found in cart', {
                    buyerId: command.buyerId,
                    announceId: command.announceId
                });
                return Result.failure('Item not found in cart');
            }

            // 3. Supprimer l'item du panier (ignorer couponId - business rule)
            const filteredItems = cart.items.filter(item => item.announceId !== command.announceId);
            const updatedCart = new Cart(
                cart.id,
                cart.buyerId,
                filteredItems,
                cart.createdAt,
                new Date()
            );

            // 4. Sauvegarder le panier mis à jour
            const savedCart = await this.cartRepository.save(updatedCart);

            // 5. Publier l'événement Kafka
            await this.publishCartItemRemovedEvent(savedCart, existingItem, logger);

            // 6. Préparer la réponse
            const response: RemoveCartItemResponse = {
                cartId: savedCart.id,
                removedItemId: existingItem.id,
                announceId: command.announceId,
                totalItems: savedCart.totalItems,
                totalAmount: savedCart.totalAmount,
                message: 'Item removed from cart successfully'
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('RemoveCartItemUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('RemoveCartItemUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in RemoveCartItemUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    buyerId: command.buyerId,
                    announceId: command.announceId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in RemoveCartItemUseCase', error as Error);
            return Result.failure('An unexpected error occurred while removing item from cart');
        }
    }

    private async publishCartItemRemovedEvent(
        cart: any,
        removedItem: any,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                cartId: cart.id,
                buyerId: cart.buyerId,
                removedItemId: removedItem.id,
                announceId: removedItem.announceId,
                quantity: removedItem.quantity,
                unitPrice: removedItem.unitPrice,
                couponId: removedItem.couponId,
                totalCartItems: cart.totalItems,
                totalCartAmount: cart.totalAmount
            };

            await this.kafkaProducer.sendCartItemRemoved(payload, logger.getCorrelationId());

            logger.info('Cart item removed event published to Kafka', {
                cartId: cart.id,
                removedItemId: removedItem.id
            });
        } catch (error) {
            logger.error('Failed to publish cart item removed event', error as Error, {
                cartId: cart.id,
                removedItemId: removedItem.id
            });
        }
    }
}