import { DomainError } from '../errors/domain.error';

export enum CouponStatus {
    ACTIVE = 'ACTIVE',
    USED = 'USED',
    EXPIRED = 'EXPIRED',
    CANCELLED = 'CANCELLED'
}

interface CouponUpdateHistoryEntry {
    version: number;
    finalPrice: number;
    expiresAt: Date;
    updatedBy: string;
    updatedAt: Date;
    reason?: string;
    messageId: string;
}

export class NegotiationCoupon {
    constructor(
        public readonly id: string,
        public readonly code: string,
        public readonly negotiationId: string,
        public readonly finalPrice: number, // Prix final en centimes FCFA
        public readonly expiresAt: Date,
        public readonly status: CouponStatus = CouponStatus.ACTIVE,
        public readonly usedAt: Date | null = null,
        public readonly usedInOrderId: string | null = null,
        public readonly updateHistory: CouponUpdateHistoryEntry[] = [],
        public readonly version: number = 1,
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date(),
        private readonly _originalPrice?: number // Prix original pour calcul discount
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


        if (this.finalPrice <= 0) {
            throw new DomainError('Final price must be positive');
        }

        if (this.finalPrice > 999999999) {
            throw new DomainError('Final price exceeds maximum allowed');
        }

        if (this.version < 1) {
            throw new DomainError('Version must be at least 1');
        }
    }

    // Getters calculés
    get finalPriceInFCFA(): number {
        return this.finalPrice / 100;
    }

    // Méthodes d'état
    get isActive(): boolean {
        return this.status === CouponStatus.ACTIVE && !this.isExpired && !this.isUsed;
    }

    get isExpired(): boolean {
        return new Date() > this.expiresAt;
    }

    get isUsed(): boolean {
        return this.status === CouponStatus.USED || this.usedAt !== null;
    }

    get isCancelled(): boolean {
        return this.status === CouponStatus.CANCELLED;
    }

    get latestUpdate(): CouponUpdateHistoryEntry | null {
        return this.updateHistory.length > 0 
            ? this.updateHistory[this.updateHistory.length - 1] 
            : null;
    }

    // Propriétés calculées pour les discounts
    get originalPrice(): number {
        return this._originalPrice || this.finalPrice;
    }

    get originalPriceInFCFA(): number {
        return this.originalPrice / 100;
    }

    get discountAmount(): number {
        return Math.max(0, this.originalPrice - this.finalPrice);
    }

    get discountAmountInFCFA(): number {
        return this.discountAmount / 100;
    }

    get discountPercentage(): number {
        if (this.originalPrice === 0) return 0;
        return Math.round((this.discountAmount / this.originalPrice) * 100);
    }

    // Méthodes d'autorisation
    canBeUsedBy(userId: string): boolean {
        return this.isActive;
    }

    // Méthodes métier
    use(orderId: string): NegotiationCoupon {
        if (!this.isActive) {
            throw new DomainError('Cannot use inactive coupon');
        }

        if (this.isExpired) {
            throw new DomainError('Cannot use expired coupon');
        }

        const now = new Date();
        
        return new NegotiationCoupon(
            this.id,
            this.code,
            this.negotiationId,
            this.finalPrice,
            this.expiresAt,
            CouponStatus.USED,
            now,
            orderId,
            this.updateHistory,
            this.version,
            this.createdAt,
            now,
            this._originalPrice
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
            this.finalPrice,
            this.expiresAt,
            CouponStatus.CANCELLED,
            this.usedAt,
            this.usedInOrderId,
            this.updateHistory,
            this.version,
            this.createdAt,
            new Date(),
            this._originalPrice
        );
    }

    updateCoupon(
        newFinalPrice: number,
        newExpiresAt: Date,
        updatedBy: string,
        reason?: string
    ): NegotiationCoupon {
        if (this.isUsed) {
            throw new DomainError('Cannot update used coupon');
        }

        const now = new Date();
        const newVersion = this.version + 1;
        
        const historyEntry: CouponUpdateHistoryEntry = {
            version: newVersion,
            finalPrice: newFinalPrice,
            expiresAt: newExpiresAt,
            updatedBy,
            updatedAt: now,
            reason,
            messageId: '' // Will be set via MessageCoupon association
        };

        const newHistory = [...this.updateHistory, historyEntry];

        return new NegotiationCoupon(
            this.id,
            this.code,
            this.negotiationId,
            newFinalPrice,
            newExpiresAt,
            this.status,
            this.usedAt,
            this.usedInOrderId,
            newHistory,
            newVersion,
            this.createdAt,
            now,
            this._originalPrice
        );
    }

    // Méthodes statiques utilitaires
    static generateCode(): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const length = Math.floor(Math.random() * 3) + 6; // 6 à 8 caractères
        let result = 'NEGO-';

        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        return result;
    }

    static getDefaultExpiration(days: number = 7): Date {
        const now = new Date();
        return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    }

    // Factory method pour créer un nouveau coupon
    static create(
        negotiationId: string,
        finalPrice: number,
        expiresAt: Date,
        createdBy: string,
        originalPrice?: number,
        id?: string
    ): NegotiationCoupon {
        const now = new Date();
        const code = NegotiationCoupon.generateCode();
        
        const initialHistoryEntry: CouponUpdateHistoryEntry = {
            version: 1,
            finalPrice,
            expiresAt,
            updatedBy: createdBy,
            updatedAt: now,
            reason: 'Création initiale',
            messageId: '' // Will be set via MessageCoupon association
        };

        return new NegotiationCoupon(
            id || crypto.randomUUID(),
            code,
            negotiationId,
            finalPrice,
            expiresAt,
            CouponStatus.ACTIVE,
            null,
            null,
            [initialHistoryEntry],
            1,
            now,
            now,
            originalPrice
        );
    }
}