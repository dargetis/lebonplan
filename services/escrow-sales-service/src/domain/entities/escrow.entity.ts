import { DomainError } from '../errors/domain.error';

export class Escrow {
    constructor(
        public readonly id: string,
        public readonly orderId: string,
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly amount: number, // En centimes FCFA
        public readonly status: string = 'PENDING',
        public readonly shippingId?: string,
        public readonly fundsLockedAt?: Date,
        public readonly fundsReleasedAt?: Date,
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date()
    ) {
        this.validateEscrow();
    }

    private validateEscrow(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('Escrow must have a valid ID');
        }

        if (!this.orderId || this.orderId.trim().length === 0) {
            throw new DomainError('Escrow must have a valid order ID');
        }

        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new DomainError('Escrow must have a valid buyer ID');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new DomainError('Escrow must have a valid seller ID');
        }

        if (this.amount <= 0) {
            throw new DomainError('Escrow amount must be positive');
        }

        // Validation business rule: un acheteur ne peut pas être son propre vendeur
        if (this.buyerId === this.sellerId) {
            throw new DomainError('Buyer and seller cannot be the same person');
        }
    }

    // Getters calculés
    get amountInFCFA(): number {
        return this.amount / 100;
    }

    // Méthodes d'état
    get isPending(): boolean {
        return this.status === 'PENDING';
    }

    get isFundsLocked(): boolean {
        return this.status === 'FUNDS_LOCKED';
    }

    get isShipped(): boolean {
        return this.status === 'SHIPPED';
    }

    get isDelivered(): boolean {
        return this.status === 'DELIVERED';
    }

    get isFundsReleased(): boolean {
        return this.status === 'FUNDS_RELEASED';
    }

    get isDispute(): boolean {
        return this.status === 'DISPUTE';
    }

    get isRefunded(): boolean {
        return this.status === 'REFUNDED';
    }

    // Méthodes métier
    lockFunds(): Escrow {
        if (!this.isPending) {
            throw new DomainError('Can only lock funds for pending escrows');
        }

        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            'FUNDS_LOCKED',
            this.shippingId,
            new Date(), // fundsLockedAt
            this.fundsReleasedAt,
            this.createdAt,
            new Date()
        );
    }

    assignShipping(shippingId: string): Escrow {
        if (!this.isFundsLocked) {
            throw new DomainError('Can only assign shipping when funds are locked');
        }

        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            this.status,
            shippingId,
            this.fundsLockedAt,
            this.fundsReleasedAt,
            this.createdAt,
            new Date()
        );
    }

    markAsShipped(): Escrow {
        if (!this.isFundsLocked) {
            throw new DomainError('Can only mark as shipped when funds are locked');
        }

        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            'SHIPPED',
            this.shippingId,
            this.fundsLockedAt,
            this.fundsReleasedAt,
            this.createdAt,
            new Date()
        );
    }

    markAsDelivered(): Escrow {
        if (!this.isShipped) {
            throw new DomainError('Can only mark as delivered when shipped');
        }

        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            'DELIVERED',
            this.shippingId,
            this.fundsLockedAt,
            this.fundsReleasedAt,
            this.createdAt,
            new Date()
        );
    }

    releaseFunds(): Escrow {
        if (!this.isDelivered) {
            throw new DomainError('Can only release funds when delivered');
        }

        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            'FUNDS_RELEASED',
            this.shippingId,
            this.fundsLockedAt,
            new Date(), // fundsReleasedAt
            this.createdAt,
            new Date()
        );
    }

    createDispute(): Escrow {
        if (this.isFundsReleased || this.isRefunded) {
            throw new DomainError('Cannot create dispute for completed escrows');
        }

        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            'DISPUTE',
            this.shippingId,
            this.fundsLockedAt,
            this.fundsReleasedAt,
            this.createdAt,
            new Date()
        );
    }

    refund(): Escrow {
        if (!this.isDispute && !this.isFundsLocked) {
            throw new DomainError('Can only refund disputed or funds-locked escrows');
        }

        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            'REFUNDED',
            this.shippingId,
            this.fundsLockedAt,
            new Date(), // fundsReleasedAt (remboursement)
            this.createdAt,
            new Date()
        );
    }

    // Validation business
    canBeShipped(): boolean {
        return this.isFundsLocked;
    }

    canBeDelivered(): boolean {
        return this.isShipped;
    }

    canReleaseFunds(): boolean {
        return this.isDelivered;
    }

    canCreateDispute(): boolean {
        return !this.isFundsReleased && !this.isRefunded;
    }

    hasShipping(): boolean {
        return !!this.shippingId;
    }

    canAssignShipping(): boolean {
        return this.isFundsLocked && !this.hasShipping();
    }

    // Méthode statique pour créer un escrow depuis une commande
    static create(
        id: string,
        orderId: string,
        buyerId: string,
        sellerId: string,
        amount: number
    ): Escrow {
        return new Escrow(
            id,
            orderId,
            buyerId,
            sellerId,
            amount,
            'PENDING'
        );
    }

    // Méthode pour calculer la durée d'escrow
    get escrowDurationInDays(): number | null {
        if (!this.fundsLockedAt) {
            return null;
        }

        const endDate = this.fundsReleasedAt || new Date();
        const diffTime = Math.abs(endDate.getTime() - this.fundsLockedAt.getTime());
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    // Validation pour les participants
    involvesBuyer(buyerId: string): boolean {
        return this.buyerId === buyerId;
    }

    involvesSeller(sellerId: string): boolean {
        return this.sellerId === sellerId;
    }

    involvesParticipant(userId: string): boolean {
        return this.involvesBuyer(userId) || this.involvesSeller(userId);
    }
}