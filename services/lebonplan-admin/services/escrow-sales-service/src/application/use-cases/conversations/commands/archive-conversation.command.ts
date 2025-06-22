export class ArchiveConversationCommand {
    constructor(
        public readonly conversationId: string,
        public readonly userId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.conversationId || this.conversationId.trim().length === 0) {
            throw new Error('Conversation ID is required');
        }

        if (!this.userId || this.userId.trim().length === 0) {
            throw new Error('User ID is required');
        }
    }
}