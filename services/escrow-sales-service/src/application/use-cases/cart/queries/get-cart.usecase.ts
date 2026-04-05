import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Cart } from '../../../../domain/entities/cart.entity';
import { Result } from '../../../common/result';
import { GetCartQuery } from './get-cart.query';
import { CartRepository } from '../../../ports/cart.repository';
import { AnnounceService, AnnounceInfo } from '../../../ports/announce.service';
import { CouponRepository } from '../../../ports/coupon.repository';

// Import tokens
import { CART_REPOSITORY, ANNOUNCE_SERVICE, COUPON_REPOSITORY } from '../../../common/injection-tokens';

export interface CartItemResponse {
    id: string;
    announceId: string;
    announceTitle: string;
    sellerId: string;
    sellerName?: string;
    quantity: number;
    unitPrice: number;
    unitPriceInFCFA: number;
    totalPrice: number;
    totalPriceInFCFA: number;
    couponId: string | null;
    couponCode?: string;
    hasCoupon: boolean;
    discountPercentage?: number;
    originalPrice?: number;
    originalPriceInFCFA?: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface GetCartResponse {
    cartId: string;
    buyerId: string;
    items: CartItemResponse[];
    totalItems: number;
    totalAmount: number;
    totalAmountInFCFA: number;
    isEmpty: boolean;
    canBeConvertedToOrder: boolean;
    createdAt: Date;
    updatedAt: Date;
}

@Injectable()
export class GetCartUseCase {
    constructor(
        @Inject(CART_REPOSITORY) private readonly cartRepository: CartRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        @Inject(COUPON_REPOSITORY) private readonly couponRepository: CouponRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetCartQuery): Promise<Result<GetCartResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetCartUseCase', {
            buyerId: query.buyerId
        });

        try {
            // 1. Récupérer le panier
            const cart = await this.cartRepository.findByBuyerId(query.buyerId);

            if (!cart) {
                // Retourner un panier vide plutôt qu'une erreur
                const emptyCartResponse: GetCartResponse = {
                    cartId: '',
                    buyerId: query.buyerId,
                    items: [],
                    totalItems: 0,
                    totalAmount: 0,
                    totalAmountInFCFA: 0,
                    isEmpty: true,
                    canBeConvertedToOrder: false,
                    createdAt: new Date(),
                    updatedAt: new Date()
                };

                const duration = Date.now() - startTime;
                this.logger.logUseCaseEnd('GetCartUseCase', true, duration, { isEmpty: true });

                return Result.success(emptyCartResponse);
            }

            // 2. Enrichir les articles avec les informations des annonces
            const enrichedItems = await this.enrichCartItems(cart);

            // 3. Préparer la réponse
            const response: GetCartResponse = {
                cartId: cart.id,
                buyerId: cart.buyerId,
                items: enrichedItems,
                totalItems: cart.totalItems,
                totalAmount: cart.totalAmount,
                totalAmountInFCFA: cart.totalAmount / 100,
                isEmpty: cart.isEmpty,
                canBeConvertedToOrder: cart.canBeConvertedToOrder(),
                createdAt: cart.createdAt,
                updatedAt: cart.updatedAt
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetCartUseCase', true, duration, {
                cartId: cart.id,
                itemCount: enrichedItems.length
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetCartUseCase', false, duration);

            this.logger.error('Unexpected error in GetCartUseCase', error as Error, {
                buyerId: query.buyerId
            });

            return Result.failure('An unexpected error occurred while retrieving cart');
        }
    }

    private async enrichCartItems(cart: Cart): Promise<CartItemResponse[]> {
        // Récupérer toutes les annonces en une seule requête
        const announceIds = cart.items.map(item => item.announceId);
        const announces = await this.announceService.getMultipleAnnounces(announceIds);

        const announceMap = new Map<string, AnnounceInfo>();
        announces.forEach(announce => announceMap.set(announce.id, announce));

        // Charger les coupons en batch pour les items qui en ont un
        const couponIds = cart.items
            .filter(item => item.couponId)
            .map(item => item.couponId as string);

        const couponMap = new Map<string, string>(); // couponId → couponCode
        if (couponIds.length > 0) {
            await Promise.all(
                couponIds.map(async (couponId) => {
                    try {
                        const coupon = await this.couponRepository.findById(couponId);
                        if (coupon) couponMap.set(couponId, coupon.code);
                    } catch {
                        // Coupon potentiellement expiré/supprimé — on continue sans
                    }
                })
            );
        }

        const enrichedItems: CartItemResponse[] = [];

        for (const item of cart.items) {
            const announceInfo = announceMap.get(item.announceId);

            if (!announceInfo) {
                this.logger.warn('Announce not found for cart item', {
                    cartId: cart.id,
                    announceId: item.announceId,
                    itemId: item.id
                });
                continue;
            }

            const enrichedItem: CartItemResponse = {
                id: item.id,
                announceId: item.announceId,
                announceTitle: announceInfo.title,
                sellerId: announceInfo.sellerId,
                sellerName: undefined,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                unitPriceInFCFA: item.unitPriceInFCFA,
                totalPrice: item.totalPrice,
                totalPriceInFCFA: item.totalPriceInFCFA,
                couponId: item.couponId,
                couponCode: item.couponId ? couponMap.get(item.couponId) : undefined,
                hasCoupon: item.hasCoupon,
                createdAt: item.createdAt,
                updatedAt: item.updatedAt
            };

            if (item.hasCoupon && announceInfo.price !== item.unitPrice) {
                enrichedItem.originalPrice = announceInfo.price;
                enrichedItem.originalPriceInFCFA = announceInfo.price / 100;
                enrichedItem.discountPercentage = item.getDiscountPercentage(announceInfo.price);
            }

            enrichedItems.push(enrichedItem);
        }

        return enrichedItems;
    }
}
