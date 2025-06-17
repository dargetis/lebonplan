export class GetCartQuery {
    constructor(
        public readonly buyerId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new Error('Buyer ID is required');
        }
    }
}