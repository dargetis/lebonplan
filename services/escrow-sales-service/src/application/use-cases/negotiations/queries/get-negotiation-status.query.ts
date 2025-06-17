export class GetNegotiationStatusQuery {
    constructor(
        public readonly announceId: string,
        public readonly buyerId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new Error('Announce ID is required');
        }

        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new Error('Buyer ID is required');
        }
    }
}