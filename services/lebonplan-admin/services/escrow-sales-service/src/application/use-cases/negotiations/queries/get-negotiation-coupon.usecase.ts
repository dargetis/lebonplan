import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetNegotiationCouponQuery } from './get-negotiation-coupon.query';
import { CouponRepository } from '../../../ports/coupon.repository';
import { NegotiationRepository } from '../../../ports/negotiation.repository';

import {
    COUPON_REPOSITORY,
    NEGOTIATION_REPOSITORY
} from '../../../common/injection-tokens';

export interface NegotiationCouponResponse {
    couponId: string;
    code: string;
    negotiationId: string;
    sellerId: string;
    buyerId: string;
    announceId: string;
    originalPrice: number;
    originalPriceInFCFA: number;
    finalPrice: number;
    finalPriceInFCFA: number;
    discountAmount: number;
    discountAmountInFCFA: number;
    discountPercentage: number;
    expiresAt: Date;
    status: string;
    isActive: boolean;
    isExpired: boolean;
    canBeUsed: boolean;
    createdAt: Date;
    updatedAt: Date;
}

@Injectable()
export class GetNegotiationCouponUseCase {
    constructor(
        @Inject(COUPON_REPOSITORY) private readonly couponRepository: CouponRepository,
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetNegotiationCouponQuery): Promise<Result<NegotiationCouponResponse | null>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetNegotiationCouponUseCase', {
            negotiationId: query.negotiationId,
            userId: query.userId
        });

        try {
            // 1. Vérifier que la négociation existe et que l'utilisateur y participe
            const negotiation = await this.negotiationRepository.findById(query.negotiationId);
            if (!negotiation) {
                this.logger.warn('Negotiation not found during coupon retrieval', {
                    negotiationId: query.negotiationId,
                    userId: query.userId
                });
                return Result.failure('Negotiation not found');
            }

            // 2. Vérifier l'autorisation (buyer ou seller de la négociation)
            if (!negotiation.isParticipant(query.userId)) {
                this.logger.warn('User not authorized to view coupon for this negotiation', {
                    negotiationId: query.negotiationId,
                    userId: query.userId,
                    buyerId: negotiation.buyerId,
                    sellerId: negotiation.sellerId
                });
                return Result.failure('Not authorized to view coupon for this negotiation');
            }

            // 3. Chercher le coupon actuel pour cette négociation
            const coupon = await this.couponRepository.findByNegotiationId(query.negotiationId);

            if (!coupon) {
                // Pas de coupon trouvé - ce n'est pas une erreur
                this.logger.info('No coupon found for negotiation', {
                    negotiationId: query.negotiationId,
                    userId: query.userId
                });

                const duration = Date.now() - startTime;
                this.logger.logUseCaseEnd('GetNegotiationCouponUseCase', true, duration, {
                    negotiationId: query.negotiationId,
                    hasCoupon: false
                });

                return Result.success(null);
            }

            // 4. Préparer la réponse
            const response: NegotiationCouponResponse = {
                couponId: coupon.id,
                code: coupon.code,
                negotiationId: coupon.negotiationId,
                sellerId: coupon.sellerId,
                buyerId: coupon.buyerId,
                announceId: coupon.announceId,
                originalPrice: coupon.originalPrice,
                originalPriceInFCFA: coupon.originalPriceInFCFA,
                finalPrice: coupon.finalPrice,
                finalPriceInFCFA: coupon.finalPriceInFCFA,
                discountAmount: coupon.discountAmount,
                discountAmountInFCFA: coupon.discountAmountInFCFA,
                discountPercentage: coupon.discountPercentage,
                expiresAt: coupon.expiresAt,
                status: coupon.status,
                isActive: coupon.isActive,
                isExpired: coupon.isExpired,
                canBeUsed: coupon.canBeUsedBy(query.userId),
                createdAt: coupon.createdAt,
                updatedAt: coupon.updatedAt
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetNegotiationCouponUseCase', true, duration, {
                negotiationId: query.negotiationId,
                userId: query.userId,
                hasCoupon: true,
                couponId: coupon.id,
                isActive: coupon.isActive
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetNegotiationCouponUseCase', false, duration);

            this.logger.error('Unexpected error in GetNegotiationCouponUseCase', error as Error, {
                negotiationId: query.negotiationId,
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving negotiation coupon');
        }
    }
}