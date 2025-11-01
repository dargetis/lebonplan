import { QueryValidationError } from '../../../../domain/errors/domain.error';

export class GetConversationMessagesQuery {
    constructor(
        public readonly conversationId: string,
        public readonly userId: string, // Pour vérifier autorisation
        public readonly limit: number = 20,
        public readonly cursor?: string // Pour pagination
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.conversationId || this.conversationId.trim().length === 0) {
            throw new QueryValidationError('Conversation ID is required');
        }

        if (!this.userId || this.userId.trim().length === 0) {
            throw new QueryValidationError('User ID is required');
        }

        if (this.limit <= 0 || this.limit > 50) {
            throw new QueryValidationError('Limit must be between 1 and 50');
        }
    }
}