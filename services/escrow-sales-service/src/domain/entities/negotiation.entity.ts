import { DomainError } from '../errors/domain.error';

export class Negotiation {
    constructor(
        public readonly id: string,
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly announceId: string,
        public readonly proposedPrice: number, // Prix proposé en centimes FCFA
        public readonly status: string = 'PENDING',
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date()
    ) {
        this.validateNegotiation();
    }

    private validateNegotiation(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('Negotiation must have a valid ID');
        }

        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new DomainError('Negotiation must have a valid buyer ID');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new DomainError('Negotiation must have a valid seller ID');
        }

        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new DomainError('Negotiation must have a valid announce ID');
        }

        if (this.buyerId === this.sellerId) {
            throw new DomainError('Buyer and seller cannot be the same person');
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
        return this.status === 'PENDING' || this.status === 'ONGOING';
    }

    // Méthodes métier simples (comme Cart)
    updateStatus(newStatus: string): Negotiation {
        return new Negotiation(
            this.id,
            this.buyerId,
            this.sellerId,
            this.announceId,
            this.proposedPrice,
            newStatus,
            this.createdAt,
            new Date()
        );
    }

    isParticipant(userId: string): boolean {
        return this.buyerId === userId || this.sellerId === userId;
    }

    getOtherParticipant(userId: string): string | null {
        if (userId === this.buyerId) return this.sellerId;
        if (userId === this.sellerId) return this.buyerId;
        return null;
    }
}