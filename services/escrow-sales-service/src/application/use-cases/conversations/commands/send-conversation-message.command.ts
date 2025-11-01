import { CommandValidationError } from '../../../../domain/errors/domain.error';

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
            throw new CommandValidationError('Conversation ID is required');
        }

        if (!this.senderId || this.senderId.trim().length === 0) {
            throw new CommandValidationError('Sender ID is required');
        }

        if (!this.message || this.message.trim().length === 0) {
            throw new CommandValidationError('Message content is required');
        }

        if (this.message.length > 1000) {
            throw new CommandValidationError('Message cannot exceed 1000 characters');
        }
    }
}