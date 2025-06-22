export class GetUserConversationsQuery {
    constructor(
        public readonly userId: string,
        public readonly includeArchived: boolean = false,
        public readonly limit: number = 20,
        public readonly offset: number = 0
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.userId || this.userId.trim().length === 0) {
            throw new Error('User ID is required');
        }

        if (this.limit < 1 || this.limit > 100) {
            throw new Error('Limit must be between 1 and 100');
        }

        if (this.offset < 0) {
            throw new Error('Offset must be non-negative');
        }
    }
}