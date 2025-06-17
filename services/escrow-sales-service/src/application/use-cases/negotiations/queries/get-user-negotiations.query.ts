export class GetUserNegotiationsQuery {
    constructor(
        public readonly userId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.userId || this.userId.trim().length === 0) {
            throw new Error('User ID is required');
        }
    }
}