import { Injectable } from '@nestjs/common';
import { PrismaClient } from '../../../generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { MessageCoupon } from '../../domain/entities/message-coupon.entity';
import { MessageCouponRepository } from '../../application/ports/message-coupon.repository';

@Injectable()
export class PrismaMessageCouponRepository implements MessageCouponRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(id: string): Promise<MessageCoupon | null> {
        try {
            this.logger.debug('Finding message coupon by ID', { id });

            const messageCouponData = await this.prisma.messageCoupon.findUnique({
                where: { id }
            });

            if (!messageCouponData) {
                this.logger.debug('Message coupon not found', { id });
                return null;
            }

            const messageCoupon = this.mapToDomain(messageCouponData);

            this.logger.debug('Message coupon found', {
                id: messageCoupon.id,
                messageId: messageCoupon.messageId,
                couponId: messageCoupon.couponId,
                couponVersion: messageCoupon.couponVersion
            });

            return messageCoupon;

        } catch (error) {
            this.logger.error('Error finding message coupon by ID', error as Error, { id });
            throw error;
        }
    }

    async findByMessageId(messageId: string): Promise<MessageCoupon | null> {
        try {
            this.logger.debug('Finding message coupon by message ID', { messageId });

            const messageCouponData = await this.prisma.messageCoupon.findUnique({
                where: { messageId }
            });

            if (!messageCouponData) {
                this.logger.debug('Message coupon not found for message', { messageId });
                return null;
            }

            const messageCoupon = this.mapToDomain(messageCouponData);

            this.logger.debug('Message coupon found for message', {
                id: messageCoupon.id,
                messageId: messageCoupon.messageId,
                couponId: messageCoupon.couponId
            });

            return messageCoupon;

        } catch (error) {
            this.logger.error('Error finding message coupon by message ID', error as Error, { messageId });
            throw error;
        }
    }

    async findByCouponId(couponId: string): Promise<MessageCoupon[]> {
        try {
            this.logger.debug('Finding message coupons by coupon ID', { couponId });

            const messageCouponsData = await this.prisma.messageCoupon.findMany({
                where: { couponId },
                orderBy: { couponVersion: 'desc' }
            });

            const messageCoupons = messageCouponsData.map(data => this.mapToDomain(data));

            this.logger.debug('Message coupons found for coupon', {
                couponId,
                count: messageCoupons.length
            });

            return messageCoupons;

        } catch (error) {
            this.logger.error('Error finding message coupons by coupon ID', error as Error, { couponId });
            throw error;
        }
    }

    async save(messageCoupon: MessageCoupon): Promise<MessageCoupon> {
        try {
            this.logger.debug('Saving message coupon', {
                id: messageCoupon.id,
                messageId: messageCoupon.messageId,
                couponId: messageCoupon.couponId,
                couponVersion: messageCoupon.couponVersion
            });

            const savedMessageCoupon = await this.prisma.messageCoupon.upsert({
                where: { id: messageCoupon.id },
                create: {
                    id: messageCoupon.id,
                    messageId: messageCoupon.messageId,
                    couponId: messageCoupon.couponId,
                    couponVersion: messageCoupon.couponVersion,
                    createdAt: messageCoupon.createdAt
                },
                update: {
                    couponVersion: messageCoupon.couponVersion
                }
            });

            const result = this.mapToDomain(savedMessageCoupon);

            this.logger.info('Message coupon saved successfully', {
                id: result.id,
                messageId: result.messageId,
                couponId: result.couponId,
                couponVersion: result.couponVersion
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving message coupon', error as Error, {
                id: messageCoupon.id,
                messageId: messageCoupon.messageId
            });
            throw error;
        }
    }

    async findByMessageIds(messageIds: string[]): Promise<MessageCoupon[]> {
        try {
            this.logger.debug('Finding message coupons by message IDs', { messageIds, count: messageIds.length });

            const messageCouponsData = await this.prisma.messageCoupon.findMany({
                where: {
                    messageId: {
                        in: messageIds
                    }
                }
            });

            const messageCoupons = messageCouponsData.map(data => this.mapToDomain(data));

            this.logger.debug('Message coupons found by message IDs', {
                requested: messageIds.length,
                found: messageCoupons.length
            });

            return messageCoupons;

        } catch (error) {
            this.logger.error('Error finding message coupons by message IDs', error as Error, { messageIds });
            throw error;
        }
    }

    async findByCouponIdAndVersion(couponId: string, version: number): Promise<MessageCoupon | null> {
        try {
            this.logger.debug('Finding message coupon by coupon ID and version', { couponId, version });

            const messageCouponData = await this.prisma.messageCoupon.findFirst({
                where: {
                    couponId: couponId,
                    couponVersion: version
                }
            });

            if (!messageCouponData) {
                this.logger.debug('Message coupon not found', { couponId, version });
                return null;
            }

            const result = this.mapToDomain(messageCouponData);
            this.logger.debug('Message coupon found', { couponId, version, messageCouponId: result.id });
            return result;
        } catch (error) {
            this.logger.error('Error finding message coupon by coupon ID and version', error as Error, { couponId, version });
            throw error;
        }
    }

    async delete(id: string): Promise<void> {
        try {
            this.logger.debug('Deleting message coupon', { id });

            await this.prisma.messageCoupon.delete({
                where: { id }
            });

            this.logger.info('Message coupon deleted successfully', { id });

        } catch (error) {
            this.logger.error('Error deleting message coupon', error as Error, { id });
            throw error;
        }
    }

    // Méthode utilitaire de mapping
    private mapToDomain(messageCouponData: any): MessageCoupon {
        return new MessageCoupon(
            messageCouponData.id,
            messageCouponData.messageId,
            messageCouponData.couponId,
            messageCouponData.couponVersion,
            messageCouponData.createdAt
        );
    }
}