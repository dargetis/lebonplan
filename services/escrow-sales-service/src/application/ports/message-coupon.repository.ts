import { MessageCoupon } from '../../domain/entities/message-coupon.entity';

export interface MessageCouponRepository {
    findById(messageCouponId: string): Promise<MessageCoupon | null>;
    findByMessageId(messageId: string): Promise<MessageCoupon | null>;
    findByMessageIds(messageIds: string[]): Promise<MessageCoupon[]>; // Batch method for performance
    findByCouponId(couponId: string): Promise<MessageCoupon[]>;
    findByCouponIdAndVersion(couponId: string, version: number): Promise<MessageCoupon | null>;
    save(messageCoupon: MessageCoupon): Promise<MessageCoupon>;
    delete(messageCouponId: string): Promise<void>;
}