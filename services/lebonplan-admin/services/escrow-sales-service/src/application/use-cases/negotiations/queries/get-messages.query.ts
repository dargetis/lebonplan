export class GetMessagesQuery {
    constructor(
        public readonly negotiationId: string,
        public readonly userId: string, // Pour vérifier autorisation
        public readonly limit: number = 20,
        public readonly cursor?: string // Pour pagination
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

        if (this.limit <= 0 || this.limit > 50) {
            throw new Error('Limit must be between 1 and 50');
        }
    }
}