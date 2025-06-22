import { DomainError } from '../errors/domain.error';

export class Message {
    constructor(
        public readonly id: string,
        public readonly conversationId: string,
        public readonly senderId: string,
        public readonly content: string,
        public readonly type: string = 'USER', // USER ou SYSTEM
        public readonly createdAt: Date = new Date()
    ) {
        this.validateMessage();
    }

    private validateMessage(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('Message must have a valid ID');
        }

        if (!this.conversationId || this.conversationId.trim().length === 0) {
            throw new DomainError('Message must have a valid conversation ID');
        }

        if (!this.senderId || this.senderId.trim().length === 0) {
            throw new DomainError('Message must have a valid sender ID');
        }

        if (!this.content || this.content.trim().length === 0) {
            throw new DomainError('Message content cannot be empty');
        }

        if (this.content.length > 1000) {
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

    // Backward compatibility getter
    get message(): string {
        return this.content;
    }


    // Factory methods pour créer différents types de messages
    static createUserMessage(
        conversationId: string,
        senderId: string,
        content: string,
        id?: string
    ): Message {
        return new Message(
            id || crypto.randomUUID(),
            conversationId,
            senderId,
            content,
            'USER'
        );
    }

    static createSystemMessage(
        conversationId: string,
        content: string,
        id?: string
    ): Message {
        return new Message(
            id || crypto.randomUUID(),
            conversationId,
            'system',
            content,
            'SYSTEM'
        );
    }
}