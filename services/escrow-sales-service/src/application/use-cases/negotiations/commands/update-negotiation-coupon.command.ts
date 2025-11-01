import { CommandValidationError } from '../../../../domain/errors/domain.error';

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
            throw new CommandValidationError('Coupon ID is required');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new CommandValidationError('Seller ID is required');
        }

        if (this.finalPrice !== undefined) {
            if (this.finalPrice <= 0) {
                throw new CommandValidationError('Final price must be positive');
            }

            if (this.finalPrice > 999999999) {
                throw new CommandValidationError('Final price exceeds maximum allowed');
            }
        }

        if (this.expiresAt !== undefined && this.expiresAt <= new Date()) {
            throw new CommandValidationError('Expiration date must be in the future');
        }

        if (this.reason && this.reason.length > 500) {
            throw new CommandValidationError('Reason cannot exceed 500 characters');
        }
    }
}