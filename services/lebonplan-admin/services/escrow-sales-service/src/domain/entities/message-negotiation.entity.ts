import { DomainError } from '../errors/domain.error';

export class MessageNegotiation {
    constructor(
        public readonly id: string,
        public readonly messageId: string,
        public readonly negotiationId: string,
        public readonly createdAt: Date = new Date()
    ) {
        this.validateAssociation();
    }

    private validateAssociation(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('MessageNegotiation must have a valid ID');
        }

        if (!this.messageId || this.messageId.trim().length === 0) {
            throw new DomainError('MessageNegotiation must have a valid message ID');
        }

        if (!this.negotiationId || this.negotiationId.trim().length === 0) {
            throw new DomainError('MessageNegotiation must have a valid negotiation ID');
        }
    }

    // Factory method
    static create(
        messageId: string,
        negotiationId: string,
        id?: string
    ): MessageNegotiation {
        return new MessageNegotiation(
            id || crypto.randomUUID(),
            messageId,
            negotiationId
        );
    }
}