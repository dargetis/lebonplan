import { DomainError } from '../errors/domain.error';
import { Message } from './message.entity';

export class Conversation {
    constructor(
        public readonly id: string,
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly archivedByBuyer: boolean = false,
        public readonly archivedBySeller: boolean = false,
        public readonly archivedAt: Date | null = null,
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date(),
        // Propriétés agrégées pour les listes
        public readonly lastMessage?: Message,
        public readonly unreadCount: number = 0,
        public readonly negotiationCount: number = 0,
        public readonly activeCouponsCount: number = 0
    ) {
        this.validateConversation();
    }

    private validateConversation(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('Conversation must have a valid ID');
        }

        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new DomainError('Conversation must have a valid buyer ID');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new DomainError('Conversation must have a valid seller ID');
        }

        if (this.buyerId === this.sellerId) {
            throw new DomainError('Buyer and seller cannot be the same person');
        }
    }

    // Getters calculés
    get isArchivedByBoth(): boolean {
        return this.archivedByBuyer && this.archivedBySeller;
    }

    get isArchived(): boolean {
        return this.archivedByBuyer || this.archivedBySeller;
    }

    get lastActivityAt(): Date {
        return this.updatedAt;
    }

    isActiveForUser(userId: string): boolean {
        if (userId === this.buyerId) {
            return !this.archivedByBuyer;
        }
        if (userId === this.sellerId) {
            return !this.archivedBySeller;
        }
        return false;
    }

    // Méthodes métier
    isParticipant(userId: string): boolean {
        return this.buyerId === userId || this.sellerId === userId;
    }

    getOtherParticipant(userId: string): string | null {
        if (userId === this.buyerId) return this.sellerId;
        if (userId === this.sellerId) return this.buyerId;
        return null;
    }

    archiveForUser(userId: string): Conversation {
        if (!this.isParticipant(userId)) {
            throw new DomainError('User is not a participant in this conversation');
        }

        const now = new Date();
        const shouldSetArchivedAt = !this.isArchived; // First time archiving

        return new Conversation(
            this.id,
            this.buyerId,
            this.sellerId,
            userId === this.buyerId ? true : this.archivedByBuyer,
            userId === this.sellerId ? true : this.archivedBySeller,
            shouldSetArchivedAt ? now : this.archivedAt,
            this.createdAt,
            now
        );
    }

    restoreForUser(userId: string): Conversation {
        if (!this.isParticipant(userId)) {
            throw new DomainError('User is not a participant in this conversation');
        }

        return new Conversation(
            this.id,
            this.buyerId,
            this.sellerId,
            userId === this.buyerId ? false : this.archivedByBuyer,
            userId === this.sellerId ? false : this.archivedBySeller,
            this.archivedAt,
            this.createdAt,
            new Date()
        );
    }

    // Factory method pour créer une nouvelle conversation
    static create(buyerId: string, sellerId: string, id?: string): Conversation {
        return new Conversation(
            id || crypto.randomUUID(),
            buyerId,
            sellerId
        );
    }
}