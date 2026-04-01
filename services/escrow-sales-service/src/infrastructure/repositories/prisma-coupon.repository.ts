import { Injectable } from '@nestjs/common';
import { PrismaClient, CouponStatus } from '@generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { NegotiationCoupon } from '../../domain/entities/negotiation-coupon.entity';
import { CouponRepository, CouponInfo } from '../../application/ports/coupon.repository';

@Injectable()
export class PrismaCouponRepository implements CouponRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    // ===============================================
    // MÉTHODES EXISTANTES (pour AddToCartUseCase)
    // ===============================================

    async findById(couponId: string): Promise<CouponInfo | null> {
        try {
            this.logger.debug('Finding coupon by ID', { couponId });

            const couponData = await this.prisma.negotiationCoupon.findUnique({
                where: { id: couponId },
                include: {
                    negotiation: {
                        include: {
                            conversation: true
                        }
                    }
                }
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
                where: { code },
                include: {
                    negotiation: {
                        include: {
                            conversation: true
                        }
                    }
                }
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

    // ===============================================
    // NOUVELLES MÉTHODES (pour NegotiationCouponUseCase)
    // ===============================================

    async findDomainById(couponId: string): Promise<NegotiationCoupon | null> {
        try {
            this.logger.debug('Finding negotiation coupon domain by ID', { couponId });

            const couponData = await this.prisma.negotiationCoupon.findUnique({
                where: { id: couponId }
            });

            if (!couponData) {
                this.logger.debug('Negotiation coupon not found', { couponId });
                return null;
            }

            return this.mapToDomain(couponData);

        } catch (error) {
            this.logger.error('Error finding negotiation coupon domain by ID', error as Error, { couponId });
            throw error;
        }
    }

    async findDomainByCode(code: string): Promise<NegotiationCoupon | null> {
        try {
            this.logger.debug('Finding negotiation coupon domain by code', { code });

            const couponData = await this.prisma.negotiationCoupon.findUnique({
                where: { code }
            });

            if (!couponData) {
                this.logger.debug('Negotiation coupon not found by code', { code });
                return null;
            }

            return this.mapToDomain(couponData);

        } catch (error) {
            this.logger.error('Error finding negotiation coupon domain by code', error as Error, { code });
            throw error;
        }
    }

    async findByNegotiationId(negotiationId: string): Promise<NegotiationCoupon | null> {
        try {
            this.logger.debug('Finding negotiation coupon by negotiation ID', { negotiationId });

            const couponData = await this.prisma.negotiationCoupon.findUnique({
                where: { negotiationId }
            });

            if (!couponData) {
                this.logger.debug('Negotiation coupon not found for negotiation', { negotiationId });
                return null;
            }

            return this.mapToDomain(couponData);

        } catch (error) {
            this.logger.error('Error finding negotiation coupon by negotiation ID', error as Error, { negotiationId });
            throw error;
        }
    }

    async findByNegotiationIds(negotiationIds: string[]): Promise<NegotiationCoupon[]> {
        try {
            if (negotiationIds.length === 0) {
                return [];
            }

            this.logger.debug('Finding negotiation coupons by negotiation IDs', {
                count: negotiationIds.length
            });

            const couponsData = await this.prisma.negotiationCoupon.findMany({
                where: {
                    negotiationId: {
                        in: negotiationIds
                    }
                }
            });

            return couponsData.map((couponData) => this.mapToDomain(couponData));

        } catch (error) {
            this.logger.error('Error finding negotiation coupons by negotiation IDs', error as Error, {
                count: negotiationIds.length
            });
            throw error;
        }
    }

    async findActiveByNegotiationId(negotiationId: string): Promise<NegotiationCoupon | null> {
        try {
            this.logger.debug('Finding active negotiation coupon by negotiation ID', { negotiationId });

            const couponData = await this.prisma.negotiationCoupon.findFirst({
                where: {
                    negotiationId,
                    status: CouponStatus.ACTIVE,
                    expiresAt: {
                        gt: new Date()
                    }
                }
            });

            if (!couponData) {
                this.logger.debug('No active negotiation coupon found for negotiation', { negotiationId });
                return null;
            }

            return this.mapToDomain(couponData);

        } catch (error) {
            this.logger.error('Error finding active negotiation coupon', error as Error, { negotiationId });
            throw error;
        }
    }

    async save(coupon: NegotiationCoupon): Promise<NegotiationCoupon> {
        try {
            this.logger.debug('Saving negotiation coupon', {
                couponId: coupon.id,
                negotiationId: coupon.negotiationId,
                code: coupon.code,
                status: coupon.status
            });

            // Vérifier si le coupon existe déjà par ID
            const existingCoupon = await this.prisma.negotiationCoupon.findUnique({
                where: { id: coupon.id }
            });

            let savedCoupon;

            if (existingCoupon) {
                // Mise à jour du coupon existant
                savedCoupon = await this.prisma.negotiationCoupon.update({
                    where: { id: coupon.id },
                    data: {
                        code: coupon.code,
                        finalPrice: coupon.finalPrice,
                        expiresAt: coupon.expiresAt,
                        status: coupon.status as CouponStatus,
                        version: coupon.version,
                        updateHistory: JSON.stringify(coupon.updateHistory),
                        updatedAt: coupon.updatedAt
                    }
                });
            } else {
                // Nouveau coupon - créer directement (plus de suppression automatique)
                savedCoupon = await this.prisma.negotiationCoupon.create({
                    data: {
                        id: coupon.id,
                        code: coupon.code,
                        negotiationId: coupon.negotiationId,
                        finalPrice: coupon.finalPrice,
                        expiresAt: coupon.expiresAt,
                        status: coupon.status as CouponStatus,
                        version: coupon.version,
                        updateHistory: JSON.stringify(coupon.updateHistory),
                        createdAt: coupon.createdAt,
                        updatedAt: coupon.updatedAt
                    }
                });
            }

            const result = this.mapToDomain(savedCoupon);

            this.logger.info('Negotiation coupon saved successfully', {
                couponId: result.id,
                negotiationId: result.negotiationId,
                code: result.code,
                isUpdate: !!existingCoupon
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving negotiation coupon', error as Error, {
                couponId: coupon.id,
                negotiationId: coupon.negotiationId
            });
            throw error;
        }
    }

    async markAsUsed(couponId: string): Promise<void> {
        try {
            this.logger.debug('Marking negotiation coupon as used', { couponId });

            await this.prisma.negotiationCoupon.update({
                where: { id: couponId },
                data: {
                    status: CouponStatus.USED,
                    updatedAt: new Date()
                }
            });

            this.logger.info('Negotiation coupon marked as used', { couponId });

        } catch (error) {
            this.logger.error('Error marking negotiation coupon as used', error as Error, { couponId });
            throw error;
        }
    }

    async markAsCancelled(couponId: string): Promise<void> {
        try {
            this.logger.debug('Marking negotiation coupon as cancelled', { couponId });

            await this.prisma.negotiationCoupon.update({
                where: { id: couponId },
                data: {
                    status: CouponStatus.CANCELLED,
                    updatedAt: new Date()
                }
            });

            this.logger.info('Negotiation coupon marked as cancelled', { couponId });

        } catch (error) {
            this.logger.error('Error marking negotiation coupon as cancelled', error as Error, { couponId });
            throw error;
        }
    }

    // ===============================================
    // MÉTHODES UTILITAIRES EXISTANTES
    // ===============================================

    async findActiveCouponsByBuyerId(buyerId: string): Promise<CouponInfo[]> {
        try {
            this.logger.debug('Finding active coupons for buyer', { buyerId });

            const coupons = await this.prisma.negotiationCoupon.findMany({
                where: {
                    negotiation: {
                        conversation: {
                            buyerId: buyerId
                        }
                    },
                    status: 'ACTIVE',
                    expiresAt: {
                        gt: new Date()
                    }
                },
                include: {
                    negotiation: {
                        include: {
                            conversation: true
                        }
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

    // ===============================================
    // MÉTHODES DE MAPPING PRIVÉES
    // ===============================================

    // Mapping pour CouponInfo (AddToCartUseCase)
    private mapToCouponInfo(couponData: any): CouponInfo {
        const conversation = couponData.negotiation?.conversation;
        const negotiation = couponData.negotiation;
        return {
            id: couponData.id,
            code: couponData.code,
            announceId: negotiation?.announceId || '',
            sellerId: conversation?.sellerId || '',
            buyerId: conversation?.buyerId || '',
            discountAmount: 0, // Sera calculé côté domain si nécessaire
            finalPrice: couponData.finalPrice,
            expiresAt: couponData.expiresAt,
            isActive: couponData.status === 'ACTIVE'
        };
    }

    // Mapping pour NegotiationCoupon (NegotiationCouponUseCase)
    private mapToDomain(couponData: any): NegotiationCoupon {
        let updateHistory = [];
        try {
            updateHistory = JSON.parse(couponData.updateHistory || '[]');
        } catch (error) {
            this.logger.warn('Invalid update history JSON for coupon', { couponId: couponData.id });
        }

        return new NegotiationCoupon(
            couponData.id,
            couponData.code,
            couponData.negotiationId,
            couponData.finalPrice,
            couponData.expiresAt,
            couponData.status,
            couponData.usedAt,
            couponData.usedInOrderId,
            updateHistory,
            couponData.version,
            couponData.createdAt,
            couponData.updatedAt
        );
    }
}
