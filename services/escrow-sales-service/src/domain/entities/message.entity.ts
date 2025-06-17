import { DomainError } from '../errors/domain.error';

export class Message {
    constructor(
        public readonly id: string,
        public readonly negotiationId: string,
        public readonly senderId: string,
        public readonly message: string,
        public readonly type: string = 'USER', // USER ou SYSTEM
        public readonly createdAt: Date = new Date()
    ) {
        this.validateMessage();
    }

    private validateMessage(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('Message must have a valid ID');
        }

        if (!this.negotiationId || this.negotiationId.trim().length === 0) {
            throw new DomainError('Message must have a valid negotiation ID');
        }

        if (!this.senderId || this.senderId.trim().length === 0) {
            throw new DomainError('Message must have a valid sender ID');
        }

        if (!this.message || this.message.trim().length === 0) {
            throw new DomainError('Message content cannot be empty');
        }

        if (this.message.length > 1000) {
            throw new DomainError('Message cannot exceed 1000 characters');
        }
    }

    // Getters utilitaires
    get isSystemMessage(): boolean {
        return this.type === 'SYSTEM';
    }

    get isUserMessage(): boolean {
        return this.type === 'USER';
    }

    // Méthodes statiques pour créer des messages système
    static createSystemMessage(
        id: string,
        negotiationId: string,
        message: string
    ): Message {
        return new Message(
            id,
            negotiationId,
            'system',
            message,
            'SYSTEM'
        );
    }
}