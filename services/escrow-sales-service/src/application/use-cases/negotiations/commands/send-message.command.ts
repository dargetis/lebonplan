export class SendMessageCommand {
    constructor(
        public readonly negotiationId: string,
        public readonly senderId: string,
        public readonly message: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.negotiationId || this.negotiationId.trim().length === 0) {
            throw new Error('Negotiation ID is required');
        }

        if (!this.senderId || this.senderId.trim().length === 0) {
            throw new Error('Sender ID is required');
        }

        if (!this.message || this.message.trim().length === 0) {
            throw new Error('Message content is required');
        }

        if (this.message.length > 1000) {
            throw new Error('Message cannot exceed 1000 characters');
        }
    }
}