import { DomainError } from '../errors/domain.error';

export enum NegotiationStatus {
    PENDING = 'PENDING',
    ONGOING = 'ONGOING',
    ACCEPTED = 'ACCEPTED',
    REJECTED = 'REJECTED',
    EXPIRED = 'EXPIRED',
    CANCELLED = 'CANCELLED'
}

export class Negotiation {
    constructor(
        public readonly id: string,
        public readonly conversationId: string,
        public readonly announceId: string,
        public readonly proposedPrice: number, // Prix proposé en centimes FCFA
        public readonly status: NegotiationStatus = NegotiationStatus.PENDING,
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date()
    ) {
        this.validateNegotiation();
    }

    private validateNegotiation(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('Negotiation must have a valid ID');
        }

        if (!this.conversationId || this.conversationId.trim().length === 0) {
            throw new DomainError('Negotiation must have a valid conversation ID');
        }

        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new DomainError('Negotiation must have a valid announce ID');
        }

        if (this.proposedPrice <= 0) {
            throw new DomainError('Proposed price must be positive');
        }

        if (this.proposedPrice > 999999999) {
            throw new DomainError('Proposed price exceeds maximum allowed');
        }
    }

    // Getters calculés (comme CartItem)
    get proposedPriceInFCFA(): number {
        return this.proposedPrice / 100;
    }

    get isActive(): boolean {
        return this.status === NegotiationStatus.PENDING || this.status === NegotiationStatus.ONGOING;
    }

    // Note: Ces méthodes nécessitent les données de conversation
    // Dans le contexte des use cases, il faut récupérer la conversation
    // pour obtenir buyerId et sellerId
    isParticipant(userId: string, conversation?: { buyerId: string; sellerId: string }): boolean {
        if (!conversation) {
            throw new DomainError('Conversation data required to check participation');
        }
        return conversation.buyerId === userId || conversation.sellerId === userId;
    }

    get buyerId(): never {
        throw new DomainError('Use conversation.buyerId instead - negotiation no longer stores buyerId directly');
    }

    get sellerId(): never {
        throw new DomainError('Use conversation.sellerId instead - negotiation no longer stores sellerId directly');
    }

    getOtherParticipant(userId: string, conversation?: { buyerId: string; sellerId: string }): string | null {
        if (!conversation) {
            throw new DomainError('Conversation data required to get other participant');
        }
        if (conversation.buyerId === userId) return conversation.sellerId;
        if (conversation.sellerId === userId) return conversation.buyerId;
        return null;
    }

    // Méthodes métier simples (comme Cart)
    updateStatus(newStatus: NegotiationStatus): Negotiation {
        return new Negotiation(
            this.id,
            this.conversationId,
            this.announceId,
            this.proposedPrice,
            newStatus,
            this.createdAt,
            new Date()
        );
    }

    // Factory method pour créer une nouvelle négociation
    static create(conversationId: string, announceId: string, proposedPrice: number, id?: string): Negotiation {
        return new Negotiation(
            id || crypto.randomUUID(),
            conversationId,
            announceId,
            proposedPrice
        );
    }
}