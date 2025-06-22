export class UpdateNegotiationCouponCommand {
    constructor(
        public readonly couponId: string,
        public readonly sellerId: string,
        public readonly finalPrice?: number,
        public readonly expiresAt?: Date,
        public readonly reason?: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.couponId || this.couponId.trim().length === 0) {
            throw new Error('Coupon ID is required');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new Error('Seller ID is required');
        }

        if (this.finalPrice !== undefined) {
            if (this.finalPrice <= 0) {
                throw new Error('Final price must be positive');
            }

            if (this.finalPrice > 999999999) {
                throw new Error('Final price exceeds maximum allowed');
            }
        }

        if (this.expiresAt !== undefined && this.expiresAt <= new Date()) {
            throw new Error('Expiration date must be in the future');
        }

        if (this.reason && this.reason.length > 500) {
            throw new Error('Reason cannot exceed 500 characters');
        }
    }
}