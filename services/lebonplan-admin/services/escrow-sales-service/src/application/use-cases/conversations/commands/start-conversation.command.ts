export class StartConversationCommand {
    constructor(
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly initialMessage?: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new Error('Buyer ID is required');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new Error('Seller ID is required');
        }

        if (this.buyerId === this.sellerId) {
            throw new Error('Buyer and seller cannot be the same person');
        }

        if (this.initialMessage && this.initialMessage.length > 1000) {
            throw new Error('Initial message cannot exceed 1000 characters');
        }
    }
}