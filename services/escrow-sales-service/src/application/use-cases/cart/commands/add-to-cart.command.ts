export class AddToCartCommand {
    constructor(
        public readonly buyerId: string,
        public readonly announceId: string,
        public readonly quantity: number = 1,
        public readonly couponId?: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new Error('Buyer ID is required');
        }

        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new Error('Announce ID is required');
        }

        if (this.quantity <= 0 || this.quantity > 99) {
            throw new Error('Quantity must be between 1 and 99');
        }

        if (this.couponId !== undefined && this.couponId.trim().length === 0) {
            throw new Error('Coupon ID cannot be empty string');
        }
    }
}