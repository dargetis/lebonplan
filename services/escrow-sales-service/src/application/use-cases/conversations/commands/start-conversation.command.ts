import { CommandValidationError } from '../../../../domain/errors/domain.error';

export class StartConversationCommand {
    constructor(
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly initialMessage?: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new CommandValidationError('Buyer ID is required');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new CommandValidationError('Seller ID is required');
        }

        // Validation moved to use case for proper error handling

        if (this.initialMessage && this.initialMessage.length > 1000) {
            throw new CommandValidationError('Initial message cannot exceed 1000 characters');
        }
    }
}