import { DomainError } from '../errors/domain.error';

export class MessageCoupon {
    constructor(
        public readonly id: string,
        public readonly messageId: string,
        public readonly couponId: string,
        public readonly couponVersion: number,
        public readonly createdAt: Date = new Date()
    ) {
        this.validateMessageCoupon();
    }

    private validateMessageCoupon(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('MessageCoupon must have a valid ID');
        }

        if (!this.messageId || this.messageId.trim().length === 0) {
            throw new DomainError('MessageCoupon must have a valid message ID');
        }
        
        if (!this.couponId || this.couponId.trim().length === 0) {
            throw new DomainError('MessageCoupon must have a valid coupon ID');
        }

        if (this.couponVersion < 1) {
            throw new DomainError('Coupon version must be at least 1');
        }
    }

    // Business logic
    isActionable(currentCouponVersion: number): boolean {
        return this.couponVersion === currentCouponVersion;
    }

    // Factory method
    static create(
        messageId: string,
        couponId: string,
        couponVersion: number,
        id?: string
    ): MessageCoupon {
        return new MessageCoupon(
            id || crypto.randomUUID(),
            messageId,
            couponId,
            couponVersion
        );
    }
}