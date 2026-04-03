import { DomainError } from '../errors/domain.error';

export class OrderItem {
    constructor(
        public readonly id: string,
        public readonly orderId: string,
        public readonly announceId: string,
        public readonly sellerId: string,
        public readonly name: string,
        public readonly quantity: number,
        public readonly unitPrice: number, // Prix final (après coupon) en centimes
        public readonly originalUnitPrice: number, // Prix original (avant coupon) en centimes
        public readonly couponId?: string,
        public readonly discountAmount: number = 0,
        public readonly metadata: any = {},
        public readonly createdAt: Date = new Date()
    ) {
        this.validateOrderItem();
    }

    private validateOrderItem(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('OrderItem must have a valid ID');
        }

        // Permettre orderId vide temporairement lors de la création depuis CartItem
        // Il sera assigné plus tard avec assignToOrder()

        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new DomainError('OrderItem must have a valid announce ID');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new DomainError('OrderItem must have a valid seller ID');
        }

        if (!this.name || this.name.trim().length === 0) {
            throw new DomainError('OrderItem must have a valid name');
        }

        if (this.quantity <= 0) {
            throw new DomainError('OrderItem quantity must be positive');
        }

        if (this.unitPrice <= 0) {
            throw new DomainError('OrderItem unit price must be positive');
        }

        if (this.originalUnitPrice <= 0) {
            throw new DomainError('OrderItem original unit price must be positive');
        }

        if (this.discountAmount < 0) {
            throw new DomainError('OrderItem discount amount cannot be negative');
        }

        if (this.unitPrice > this.originalUnitPrice) {
            throw new DomainError('OrderItem unit price cannot be greater than original price');
        }
    }

    // Getters calculés
    get unitPriceInFCFA(): number {
        return this.unitPrice / 100;
    }

    get originalUnitPriceInFCFA(): number {
        return this.originalUnitPrice / 100;
    }

    get discountAmountInFCFA(): number {
        return this.discountAmount / 100;
    }

    get totalPrice(): number {
        return this.unitPrice * this.quantity;
    }

    get totalPriceInFCFA(): number {
        return this.totalPrice / 100;
    }

    get totalOriginalPrice(): number {
        return this.originalUnitPrice * this.quantity;
    }

    get totalDiscountAmount(): number {
        return this.discountAmount * this.quantity;
    }

    get discountPercentage(): number {
        if (this.originalUnitPrice <= 0) {
            return 0;
        }
        return Math.round((this.discountAmount / this.originalUnitPrice) * 100);
    }

    get hasCoupon(): boolean {
        return !!this.couponId;
    }

    get hasDiscount(): boolean {
        return this.discountAmount > 0;
    }

    // Méthode statique pour créer depuis CartItem
    static fromCartItem(cartItem: any): OrderItem {
        // Calculer la réduction si coupon utilisé
        const discountAmount = cartItem.originalUnitPrice
            ? cartItem.originalUnitPrice - cartItem.unitPrice
            : 0;

        return new OrderItem(
            cartItem.id, // Garder l'ID du CartItem pour traçabilité
            '', // orderId sera défini lors de l'assignation
            cartItem.announceId,
            cartItem.sellerId, // Doit être enrichi par le service
            cartItem.name || cartItem.announceTitle, // Nom figé de l'annonce
            cartItem.quantity,
            cartItem.unitPrice,
            cartItem.originalUnitPrice || cartItem.unitPrice,
            cartItem.couponId,
            discountAmount,
            {
                // Métadonnées pour traçabilité
                cartItemId: cartItem.id,
                addedToCartAt: cartItem.createdAt,
                categoryId: cartItem.categoryId,
                priceDisplayMode: cartItem.priceDisplayMode || 'without_commission',
                pricingRefs: Array.isArray(cartItem.pricingRefs) ? cartItem.pricingRefs : [],
            }
        );
    }

    // Assignation de l'ordre
    assignToOrder(orderId: string): OrderItem {
        return new OrderItem(
            this.id,
            orderId,
            this.announceId,
            this.sellerId,
            this.name,
            this.quantity,
            this.unitPrice,
            this.originalUnitPrice,
            this.couponId,
            this.discountAmount,
            this.metadata,
            this.createdAt
        );
    }

    // Validation pour un vendeur spécifique
    belongsToSeller(sellerId: string): boolean {
        return this.sellerId === sellerId;
    }

    // Validation pour une annonce spécifique
    isForAnnounce(announceId: string): boolean {
        return this.announceId === announceId;
    }
}
