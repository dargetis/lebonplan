export class StartNegotiationCommand {
    constructor(
        public readonly buyerId: string,
        public readonly announceId: string,
        public readonly proposedPrice: number // Prix en centimes FCFA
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

        if (this.proposedPrice <= 0) {
            throw new Error('Proposed price must be positive');
        }

        if (this.proposedPrice > 999999999) {
            throw new Error('Proposed price exceeds maximum allowed');
        }
    }
}