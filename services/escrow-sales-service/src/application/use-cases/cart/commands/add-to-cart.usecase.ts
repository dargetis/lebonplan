import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { Cart } from '../../../../domain/entities/cart.entity';
import { CartItem } from '../../../../domain/entities/cart-item.entity';
import { DomainError, SelfPurchaseError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { AddToCartCommand } from './add-to-cart.command';
import { CartRepository } from '../../../ports/cart.repository';
import { AnnounceService } from '../../../ports/announce.service';
import { CouponRepository, CouponInfo } from '../../../ports/coupon.repository';

// Import tokens
import { CART_REPOSITORY, ANNOUNCE_SERVICE, COUPON_REPOSITORY } from '../../../common/injection-tokens';

export interface AddToCartResponse {
    cartId: string;
    itemId: string;
    totalItems: number;
    totalAmount: number;
    message: string;
}

@Injectable()
export class AddToCartUseCase {
    constructor(
        @Inject(CART_REPOSITORY) private readonly cartRepository: CartRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        @Inject(COUPON_REPOSITORY) private readonly couponRepository: CouponRepository,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: AddToCartCommand, requestLogger?: LoggerService): Promise<Result<AddToCartResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('AddToCartUseCase', {
            buyerId: command.buyerId,
            announceId: command.announceId,
            quantity: command.quantity,
            couponId: command.couponId
        });

        try {
            // 1. Validation de l'annonce
            const announceInfo = await this.announceService.getAnnounceById(command.announceId);
            if (!announceInfo) {
                logger.warn('Announce not found during add to cart', {
                    announceId: command.announceId,
                    buyerId: command.buyerId
                });
                return Result.failure('Announce not found');
            }

            if (!announceInfo.isAvailable) {
                logger.warn('Announce not available during add to cart', {
                    announceId: command.announceId,
                    buyerId: command.buyerId
                });
                return Result.failure('Announce is not available');
            }

            // 2. Règle métier : Pas d'auto-achat
            if (announceInfo.sellerId === command.buyerId) {
                logger.warn('Self-purchase attempt detected', {
                    announceId: command.announceId,
                    buyerId: command.buyerId,
                    sellerId: announceInfo.sellerId
                });
                throw new SelfPurchaseError();
            }

            // 3. Validation du coupon si fourni
            let finalPrice = announceInfo.price;
            if (command.couponId) {
                const couponValidation = await this.validateCoupon(
                    command.couponId,
                    command.buyerId,
                    command.announceId,
                    logger
                );

                if (couponValidation.isFailure) {
                    return Result.failure(couponValidation.error);
                }

                finalPrice = couponValidation.value.finalPrice;
            }

            // 4. Récupérer ou créer le panier
            let cart = await this.cartRepository.findByBuyerId(command.buyerId);
            if (!cart) {
                cart = new Cart(uuidv4(), command.buyerId);
                logger.info('New cart created for buyer', {
                    cartId: cart.id,
                    buyerId: command.buyerId
                });
            }

            // 5. Vérifier la quantité disponible (en tenant compte du panier existant)
            const existingQuantity = cart.items
                .filter(item => item.announceId === command.announceId)
                .reduce((total, item) => total + item.quantity, 0);

            const totalQuantity = existingQuantity + command.quantity;

            // Décrémentation : refuser si la quantité résultante atteint 0 (utiliser delete)
            if (totalQuantity <= 0) {
                return Result.failure('Quantité minimale atteinte. Utilisez "Supprimer" pour retirer l\'article du panier.');
            }

            if (totalQuantity > announceInfo.stockQuantity) {
                logger.warn('Insufficient stock for add to cart', {
                    announceId: command.announceId,
                    buyerId: command.buyerId,
                    existingQuantity,
                    requestedQuantity: command.quantity,
                    totalQuantity,
                    availableStock: announceInfo.stockQuantity
                });
                return Result.failure(`Insufficient stock. Available: ${announceInfo.stockQuantity}, Already in cart: ${existingQuantity}, Requested: ${command.quantity}, Total would be: ${totalQuantity}`);
            }

            // 6. Créer l'article et l'ajouter au panier
            // Pour les décrements (quantité négative) : updateItemQuantity avec la quantité finale
            // Pour les incréments/ajouts (quantité positive) : addItem avec le delta
            let updatedCart: Cart;
            let itemId: string;

            if (command.quantity < 0) {
                // Décrémentation : on met à jour directement avec la quantité finale calculée
                // Récupérer le couponId existant pour le matching dans cart.entity
                const existingItem = cart.items.find(item => item.announceId === command.announceId);
                const couponId = command.couponId ?? existingItem?.couponId ?? undefined;
                itemId = existingItem!.id;
                updatedCart = cart.updateItemQuantity(command.announceId, totalQuantity, couponId);
            } else {
                // Incrémentation / ajout : delta positif passé à CartItem
                const cartItem = new CartItem(
                    uuidv4(),
                    cart.id,
                    command.announceId,
                    command.quantity,
                    finalPrice,
                    command.couponId || null
                );
                itemId = cartItem.id;
                updatedCart = cart.addItem(cartItem);
            }

            // 7. Sauvegarder le panier
            const savedCart = await this.cartRepository.save(updatedCart);

            // 8. Publier l'événement Kafka
            const savedItem = savedCart.items.find(item => item.id === itemId);
            if (savedItem) {
                await this.publishCartItemAddedEvent(savedCart, savedItem, announceInfo, logger);
            }

            // 9. Préparer la réponse
            const response: AddToCartResponse = {
                cartId: savedCart.id,
                itemId: itemId,
                totalItems: savedCart.totalItems,
                totalAmount: savedCart.totalAmount,
                message: command.couponId
                    ? `Item added to cart with ${Math.round(((announceInfo.price - finalPrice) / announceInfo.price) * 100)}% discount`
                    : command.quantity < 0 ? 'Item quantity updated in cart' : 'Item added to cart successfully'
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('AddToCartUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('AddToCartUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in AddToCartUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    buyerId: command.buyerId,
                    announceId: command.announceId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in AddToCartUseCase', error as Error);
            return Result.failure('An unexpected error occurred while adding item to cart');
        }
    }

    private async validateCoupon(
        couponId: string,
        buyerId: string,
        announceId: string,
        logger: LoggerService
    ): Promise<Result<{ finalPrice: number }>> {
        const couponInfo = await this.couponRepository.findById(couponId);

        if (!couponInfo) {
            logger.warn('Coupon not found during validation', {
                couponId,
                buyerId,
                announceId
            });
            return Result.failure('Coupon not found');
        }

        if (!couponInfo.isActive) {
            logger.warn('Inactive coupon used', {
                couponId,
                buyerId,
                announceId
            });
            return Result.failure('Coupon is not active');
        }

        if (couponInfo.buyerId !== buyerId) {
            logger.warn('Coupon ownership mismatch', {
                couponId,
                buyerId,
                couponBuyerId: couponInfo.buyerId
            });
            return Result.failure('Coupon does not belong to this buyer');
        }

        if (couponInfo.announceId !== announceId) {
            logger.warn('Coupon announce mismatch', {
                couponId,
                announceId,
                couponAnnounceId: couponInfo.announceId
            });
            return Result.failure('Coupon is not valid for this announce');
        }

        if (new Date() > couponInfo.expiresAt) {
            logger.warn('Expired coupon used', {
                couponId,
                expiresAt: couponInfo.expiresAt
            });
            return Result.failure('Coupon has expired');
        }

        logger.info('Coupon validated successfully', {
            couponId,
            finalPrice: couponInfo.finalPrice,
            discountAmount: couponInfo.discountAmount
        });

        return Result.success({ finalPrice: couponInfo.finalPrice });
    }

    private async publishCartItemAddedEvent(
        cart: Cart,
        item: CartItem,
        announceInfo: any,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                cartId: cart.id,
                buyerId: cart.buyerId,
                announceId: item.announceId,
                sellerId: announceInfo.sellerId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                couponId: item.couponId,
                totalCartItems: cart.totalItems,
                totalCartAmount: cart.totalAmount,
                announceTitle: announceInfo.title
            };

            // Passer le correlation ID du logger au producer
            await this.kafkaProducer.sendCartItemAdded(payload, logger.getCorrelationId());

            logger.info('Cart item added event published to Kafka', {
                cartId: cart.id,
                announceId: item.announceId,
                topic: 'escrow.cart.item.added'
            });
        } catch (error) {
            // Ne pas faire échouer le use case si l'événement Kafka échoue
            logger.error('Failed to publish cart item added event', error as Error, {
                cartId: cart.id,
                announceId: item.announceId
            });
        }
    }
}