import { CommandValidationError } from '../../../../domain/errors/domain.error';

export class ArchiveConversationCommand {
    constructor(
        public readonly conversationId: string,
        public readonly userId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.conversationId || this.conversationId.trim().length === 0) {
            throw new CommandValidationError('Conversation ID is required');
        }

        if (!this.userId || this.userId.trim().length === 0) {
            throw new CommandValidationError('User ID is required');
        }
    }
}