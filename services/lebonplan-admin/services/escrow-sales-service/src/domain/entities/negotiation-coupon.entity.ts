import { DomainError } from '../errors/domain.error';

export class NegotiationCoupon {
    constructor(
        public readonly id: string,
        public readonly code: string,
        public readonly negotiationId: string,
        public readonly sellerId: string,
        public readonly buyerId: string,
        public readonly announceId: string,
        public readonly discountAmount: number, // Montant de réduction en centimes FCFA
        public readonly finalPrice: number, // Prix final après réduction en centimes FCFA
        public readonly expiresAt: Date,
        public readonly status: string = 'ACTIVE',
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date()
    ) {
        this.validateNegotiationCoupon();
    }

    private validateNegotiationCoupon(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('NegotiationCoupon must have a valid ID');
        }

        if (!this.code || this.code.trim().length === 0) {
            throw new DomainError('NegotiationCoupon must have a valid code');
        }

        if (!this.negotiationId || this.negotiationId.trim().length === 0) {
            throw new DomainError('NegotiationCoupon must have a valid negotiation ID');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new DomainError('NegotiationCoupon must have a valid seller ID');
        }

        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new DomainError('NegotiationCoupon must have a valid buyer ID');
        }

        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new DomainError('NegotiationCoupon must have a valid announce ID');
        }

        if (this.sellerId === this.buyerId) {
            throw new DomainError('Seller and buyer cannot be the same person');
        }

        if (this.discountAmount < 0) {
            throw new DomainError('Discount amount cannot be negative');
        }

        if (this.finalPrice <= 0) {
            throw new DomainError('Final price must be positive');
        }

        if (this.finalPrice > 999999999) {
            throw new DomainError('Final price exceeds maximum allowed');
        }

        if (this.discountAmount > 999999999) {
            throw new DomainError('Discount amount exceeds maximum allowed');
        }

        if (this.expiresAt <= new Date()) {
            throw new DomainError('Expiration date must be in the future');
        }
    }

    // Getters calculés (comme CartItem et Negotiation)
    get finalPriceInFCFA(): number {
        return this.finalPrice / 100;
    }

    get discountAmountInFCFA(): number {
        return this.discountAmount / 100;
    }

    get originalPrice(): number {
        return this.finalPrice + this.discountAmount;
    }

    get originalPriceInFCFA(): number {
        return this.originalPrice / 100;
    }

    get discountPercentage(): number {
        if (this.originalPrice <= 0) {
            return 0;
        }
        return Math.round((this.discountAmount / this.originalPrice) * 100);
    }

    // Méthodes d'état
    get isActive(): boolean {
        return this.status === 'ACTIVE' && !this.isExpired;
    }

    get isExpired(): boolean {
        return new Date() > this.expiresAt;
    }

    get isUsed(): boolean {
        return this.status === 'USED';
    }

    get isCancelled(): boolean {
        return this.status === 'CANCELLED';
    }

    // Méthodes métier
    use(): NegotiationCoupon {
        if (!this.isActive) {
            throw new DomainError('Cannot use inactive coupon');
        }

        if (this.isExpired) {
            throw new DomainError('Cannot use expired coupon');
        }

        return new NegotiationCoupon(
            this.id,
            this.code,
            this.negotiationId,
            this.sellerId,
            this.buyerId,
            this.announceId,
            this.discountAmount,
            this.finalPrice,
            this.expiresAt,
            'USED',
            this.createdAt,
            new Date()
        );
    }

    cancel(): NegotiationCoupon {
        if (this.isUsed) {
            throw new DomainError('Cannot cancel used coupon');
        }

        return new NegotiationCoupon(
            this.id,
            this.code,
            this.negotiationId,
            this.sellerId,
            this.buyerId,
            this.announceId,
            this.discountAmount,
            this.finalPrice,
            this.expiresAt,
            'CANCELLED',
            this.createdAt,
            new Date()
        );
    }

    // Validation de l'autorisation d'utilisation
    canBeUsedBy(userId: string): boolean {
        return this.buyerId === userId && this.isActive;
    }

    // Validation de la propriété (seller peut le gérer)
    isOwnedBy(userId: string): boolean {
        return this.sellerId === userId;
    }

    // Validation pour une annonce spécifique
    isValidForAnnounce(announceId: string): boolean {
        return this.announceId === announceId && this.isActive;
    }

    // Méthode statique pour générer un code unique
    static generateCode(): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const length = Math.floor(Math.random() * 3) + 6; // 6 à 8 caractères
        let result = '';

        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        return result;
    }

    // Méthode statique pour calculer l'expiration par défaut (30 min)
    static getDefaultExpiration(): Date {
        const now = new Date();
        return new Date(now.getTime() + 30 * 60 * 1000); // 30 minutes
    }

    // Méthode utilitaire pour créer un nouveau coupon remplaçant l'ancien
    static createReplacementCoupon(
        id: string,
        existingCoupon: NegotiationCoupon,
        newFinalPrice: number,
        originalPrice: number
    ): NegotiationCoupon {
        const newDiscountAmount = originalPrice - newFinalPrice;

        if (newDiscountAmount < 0) {
            throw new DomainError('Final price cannot be greater than original price');
        }

        return new NegotiationCoupon(
            id,
            NegotiationCoupon.generateCode(),
            existingCoupon.negotiationId,
            existingCoupon.sellerId,
            existingCoupon.buyerId,
            existingCoupon.announceId,
            newDiscountAmount,
            newFinalPrice,
            NegotiationCoupon.getDefaultExpiration()
        );
    }
}