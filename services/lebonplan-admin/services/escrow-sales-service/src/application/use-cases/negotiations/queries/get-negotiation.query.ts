export class GetNegotiationQuery {
    constructor(
        public readonly negotiationId: string,
        public readonly userId: string // Pour vérifier que l'user est participant
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.negotiationId || this.negotiationId.trim().length === 0) {
            throw new Error('Negotiation ID is required');
        }

        if (!this.userId || this.userId.trim().length === 0) {
            throw new Error('User ID is required');
        }
    }
}