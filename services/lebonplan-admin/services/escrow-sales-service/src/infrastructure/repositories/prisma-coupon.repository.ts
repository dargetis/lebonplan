import { Injectable } from '@nestjs/common';
import { PrismaClient } from '../../../generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { CouponRepository, CouponInfo } from '../../application/ports/coupon.repository';

@Injectable()
export class PrismaCouponRepository implements CouponRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(couponId: string): Promise<CouponInfo | null> {
        try {
            this.logger.debug('Finding coupon by ID', { couponId });

            const couponData = await this.prisma.negotiationCoupon.findUnique({
                where: { id: couponId }
            });

            if (!couponData) {
                this.logger.debug('Coupon not found', { couponId });
                return null;
            }

            const couponInfo = this.mapToCouponInfo(couponData);

            this.logger.debug('Coupon found', {
                couponId: couponInfo.id,
                buyerId: couponInfo.buyerId,
                announceId: couponInfo.announceId,
                isActive: couponInfo.isActive
            });

            return couponInfo;

        } catch (error) {
            this.logger.error('Error finding coupon by ID', error as Error, { couponId });
            throw error;
        }
    }

    async findByCode(code: string): Promise<CouponInfo | null> {
        try {
            this.logger.debug('Finding coupon by code', { code });

            const couponData = await this.prisma.negotiationCoupon.findUnique({
                where: { code }
            });

            if (!couponData) {
                this.logger.debug('Coupon not found by code', { code });
                return null;
            }

            const couponInfo = this.mapToCouponInfo(couponData);

            this.logger.debug('Coupon found by code', {
                couponId: couponInfo.id,
                code: couponInfo.code,
                buyerId: couponInfo.buyerId,
                isActive: couponInfo.isActive
            });

            return couponInfo;

        } catch (error) {
            this.logger.error('Error finding coupon by code', error as Error, { code });
            throw error;
        }
    }

    async isCouponValid(couponId: string, buyerId: string, announceId: string): Promise<boolean> {
        try {
            this.logger.debug('Validating coupon', { couponId, buyerId, announceId });

            const coupon = await this.findById(couponId);

            if (!coupon) {
                this.logger.debug('Coupon validation failed: not found', { couponId });
                return false;
            }

            const isValid =
                coupon.isActive &&
                coupon.buyerId === buyerId &&
                coupon.announceId === announceId &&
                new Date() <= coupon.expiresAt;

            this.logger.debug('Coupon validation result', {
                couponId,
                buyerId,
                announceId,
                isValid,
                reasons: {
                    isActive: coupon.isActive,
                    buyerMatch: coupon.buyerId === buyerId,
                    announceMatch: coupon.announceId === announceId,
                    notExpired: new Date() <= coupon.expiresAt
                }
            });

            return isValid;

        } catch (error) {
            this.logger.error('Error validating coupon', error as Error, {
                couponId,
                buyerId,
                announceId
            });
            return false;
        }
    }

    // Mapping utility
    private mapToCouponInfo(couponData: any): CouponInfo {
        return {
            id: couponData.id,
            code: couponData.code,
            announceId: couponData.announceId,
            sellerId: couponData.sellerId,
            buyerId: couponData.buyerId,
            discountAmount: couponData.discountAmount,
            finalPrice: couponData.finalPrice,
            expiresAt: couponData.expiresAt,
            isActive: couponData.status === 'ACTIVE'
        };
    }

    // Méthodes utilitaires additionnelles
    async findActiveCouponsByBuyerId(buyerId: string): Promise<CouponInfo[]> {
        try {
            this.logger.debug('Finding active coupons for buyer', { buyerId });

            const coupons = await this.prisma.negotiationCoupon.findMany({
                where: {
                    buyerId,
                    status: 'ACTIVE',
                    expiresAt: {
                        gt: new Date()
                    }
                },
                orderBy: { expiresAt: 'asc' }
            });

            const couponInfos = coupons.map(coupon => this.mapToCouponInfo(coupon));

            this.logger.debug('Active coupons found for buyer', {
                buyerId,
                count: couponInfos.length
            });

            return couponInfos;

        } catch (error) {
            this.logger.error('Error finding active coupons for buyer', error as Error, { buyerId });
            throw error;
        }
    }

    async countExpiredCoupons(): Promise<number> {
        try {
            this.logger.debug('Counting expired coupons');

            const count = await this.prisma.negotiationCoupon.count({
                where: {
                    expiresAt: {
                        lt: new Date()
                    },
                    status: 'ACTIVE'
                }
            });

            this.logger.debug('Expired coupons count', { count });
            return count;

        } catch (error) {
            this.logger.error('Error counting expired coupons', error as Error);
            throw error;
        }
    }
}