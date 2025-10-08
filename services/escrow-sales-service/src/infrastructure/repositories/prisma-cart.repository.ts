import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { Cart } from '../../domain/entities/cart.entity';
import { CartItem } from '../../domain/entities/cart-item.entity';
import { CartRepository } from '../../application/ports/cart.repository';

@Injectable()
export class PrismaCartRepository implements CartRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findByBuyerId(buyerId: string): Promise<Cart | null> {
        try {
            this.logger.debug('Finding cart by buyer ID', { buyerId });

            const cartData = await this.prisma.cart.findFirst({
                where: { buyerId },
                include: {
                    items: {
                        orderBy: { createdAt: 'asc' }
                    }
                }
            });

            if (!cartData) {
                this.logger.debug('Cart not found for buyer', { buyerId });
                return null;
            }

            const cart = this.mapToDomain(cartData);

            this.logger.debug('Cart found', {
                cartId: cart.id,
                buyerId: cart.buyerId,
                itemCount: cart.items.length
            });

            return cart;

        } catch (error) {
            this.logger.error('Error finding cart by buyer ID', error as Error, { buyerId });
            throw error;
        }
    }

    async save(cart: Cart): Promise<Cart> {
        try {
            this.logger.debug('Saving cart', {
                cartId: cart.id,
                buyerId: cart.buyerId,
                itemCount: cart.items.length
            });

            // Utiliser une transaction pour garantir la cohérence
            const result = await this.prisma.$transaction(async (tx) => {
                // 1. Upsert le panier
                const savedCart = await tx.cart.upsert({
                    where: { id: cart.id },
                    create: {
                        id: cart.id,
                        buyerId: cart.buyerId,
                        createdAt: cart.createdAt,
                        updatedAt: cart.updatedAt
                    },
                    update: {
                        updatedAt: cart.updatedAt
                    }
                });

                // 2. Supprimer tous les anciens items du panier
                await tx.cartItem.deleteMany({
                    where: { cartId: cart.id }
                });

                // 3. Insérer les nouveaux items
                if (cart.items.length > 0) {
                    await tx.cartItem.createMany({
                        data: cart.items.map(item => ({
                            id: item.id,
                            cartId: item.cartId,
                            announceId: item.announceId,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            couponId: item.couponId,
                            createdAt: item.createdAt,
                            updatedAt: item.updatedAt
                        }))
                    });
                }

                // 4. Récupérer le panier complet avec ses items
                return await tx.cart.findUniqueOrThrow({
                    where: { id: cart.id },
                    include: {
                        items: {
                            orderBy: { createdAt: 'asc' }
                        }
                    }
                });
            });

            const savedCart = this.mapToDomain(result);

            this.logger.info('Cart saved successfully', {
                cartId: savedCart.id,
                buyerId: savedCart.buyerId,
                itemCount: savedCart.items.length
            });

            return savedCart;

        } catch (error) {
            this.logger.error('Error saving cart', error as Error, {
                cartId: cart.id,
                buyerId: cart.buyerId
            });
            throw error;
        }
    }

    async delete(cartId: string): Promise<void> {
        try {
            this.logger.debug('Deleting cart', { cartId });

            await this.prisma.$transaction(async (tx) => {
                // Les items seront supprimés automatiquement par CASCADE
                await tx.cart.delete({
                    where: { id: cartId }
                });
            });

            this.logger.info('Cart deleted successfully', { cartId });

        } catch (error) {
            this.logger.error('Error deleting cart', error as Error, { cartId });
            throw error;
        }
    }

    async existsByBuyerId(buyerId: string): Promise<boolean> {
        try {
            this.logger.debug('Checking if cart exists for buyer', { buyerId });

            const count = await this.prisma.cart.count({
                where: { buyerId }
            });

            const exists = count > 0;
            this.logger.debug('Cart existence check result', { buyerId, exists });

            return exists;

        } catch (error) {
            this.logger.error('Error checking cart existence', error as Error, { buyerId });
            throw error;
        }
    }

    async clearCartByBuyerId(buyerId: string): Promise<void> {
        try {
            this.logger.debug('Clearing cart for buyer', { buyerId });

            await this.prisma.$transaction(async (tx) => {
                // Supprimer tous les items du cart de ce buyer
                await tx.cartItem.deleteMany({
                    where: {
                        cart: {
                            buyerId: buyerId
                        }
                    }
                });

                // Optionnellement, supprimer le cart lui-même
                await tx.cart.deleteMany({
                    where: { buyerId }
                });
            });

            this.logger.info('Cart cleared successfully for buyer', { buyerId });

        } catch (error) {
            this.logger.error('Error clearing cart for buyer', error as Error, { buyerId });
            throw error;
        }
    }

    // Méthodes utilitaires de mapping
    private mapToDomain(cartData: any): Cart {
        const cartItems = cartData.items.map((itemData: any) =>
            new CartItem(
                itemData.id,
                itemData.cartId,
                itemData.announceId,
                itemData.quantity,
                itemData.unitPrice,
                itemData.couponId,
                itemData.createdAt,
                itemData.updatedAt
            )
        );

        return new Cart(
            cartData.id,
            cartData.buyerId,
            cartItems,
            cartData.createdAt,
            cartData.updatedAt
        );
    }

    // Méthodes additionnelles pour statistiques/debug
    async getCartStats(buyerId: string): Promise<{
        totalCarts: number;
        totalItems: number;
        totalValue: number;
    }> {
        try {
            const stats = await this.prisma.cart.aggregate({
                where: { buyerId },
                _count: { id: true }
            });

            const itemStats = await this.prisma.cartItem.aggregate({
                where: {
                    cart: { buyerId }
                },
                _count: { id: true },
                _sum: {
                    quantity: true,
                    unitPrice: true
                }
            });

            return {
                totalCarts: stats._count.id || 0,
                totalItems: itemStats._sum.quantity || 0,
                totalValue: itemStats._sum.unitPrice || 0
            };

        } catch (error) {
            this.logger.error('Error getting cart stats', error as Error, { buyerId });
            throw error;
        }
    }

    // Nettoyage des paniers vides (utilitaire)
    async cleanupEmptyCarts(): Promise<number> {
        try {
            this.logger.debug('Cleaning up empty carts');

            const result = await this.prisma.cart.deleteMany({
                where: {
                    items: {
                        none: {}
                    }
                }
            });

            this.logger.info('Empty carts cleaned up', { deletedCount: result.count });
            return result.count;

        } catch (error) {
            this.logger.error('Error cleaning up empty carts', error as Error);
            throw error;
        }
    }
}