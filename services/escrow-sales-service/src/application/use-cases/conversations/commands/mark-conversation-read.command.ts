export class MarkConversationReadCommand {
    constructor(
        public readonly conversationId: string,
        public readonly userId: string,
        public readonly readAt: Date = new Date()
    ) {
        if (!conversationId || conversationId.trim().length === 0) {
            throw new Error('Conversation ID is required');
        }

        if (!userId || userId.trim().length === 0) {
            throw new Error('User ID is required');
        }
    }
}
