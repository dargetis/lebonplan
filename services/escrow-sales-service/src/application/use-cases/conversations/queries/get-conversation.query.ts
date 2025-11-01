import { QueryValidationError } from '../../../../domain/errors/domain.error';

export class GetConversationQuery {
    constructor(
        public readonly conversationId: string,
        public readonly userId: string // Pour vérifier que l'user est participant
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
    }
}