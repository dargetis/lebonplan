export class SendConversationMessageCommand {
    constructor(
        public readonly conversationId: string,
        public readonly senderId: string,
        public readonly message: string,
        public readonly negotiationId?: string // Optional: si le message est lié à une négociation spécifique
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.conversationId || this.conversationId.trim().length === 0) {
            throw new Error('Conversation ID is required');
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