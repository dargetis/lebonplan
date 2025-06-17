import { DomainError } from '../errors/domain.error';

export class CartItem {
    constructor(
        public readonly id: string,
        public readonly cartId: string,
        public readonly announceId: string,
        public readonly quantity: number,
        public readonly unitPrice: number, // Price in FCFA cents
        public readonly couponId: string | null = null,
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date()
    ) {
        this.validateCartItem();
    }

    private validateCartItem(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('CartItem must have a valid ID');
        }

        if (!this.cartId || this.cartId.trim().length === 0) {
            throw new DomainError('CartItem must have a valid cart ID');
        }

        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new DomainError('CartItem must have a valid announce ID');
        }

        if (this.quantity <= 0) {
            throw new DomainError('CartItem quantity must be positive');
        }

        if (this.quantity > 99) {
            throw new DomainError('CartItem quantity cannot exceed 99');
        }

        if (this.unitPrice <= 0) {
            throw new DomainError('CartItem unit price must be positive');
        }

        if (this.unitPrice > 999999999) { // 9,999,999.99 FCFA max
            throw new DomainError('CartItem unit price exceeds maximum allowed');
        }
    }

    // Règles métier des articles
    updateQuantity(newQuantity: number): CartItem {
        if (newQuantity <= 0) {
            throw new DomainError('Quantity must be positive');
        }

        if (newQuantity > 99) {
            throw new DomainError('Quantity cannot exceed 99');
        }

        return new CartItem(
            this.id,
            this.cartId,
            this.announceId,
            newQuantity,
            this.unitPrice,
            this.couponId,
            this.createdAt,
            new Date()
        );
    }

    updatePrice(newUnitPrice: number): CartItem {
        if (newUnitPrice <= 0) {
            throw new DomainError('Unit price must be positive');
        }

        return new CartItem(
            this.id,
            this.cartId,
            this.announceId,
            this.quantity,
            newUnitPrice,
            this.couponId,
            this.createdAt,
            new Date()
        );
    }

    applyCoupon(couponId: string, discountedPrice: number): CartItem {
        if (!couponId || couponId.trim().length === 0) {
            throw new DomainError('Coupon ID cannot be empty');
        }

        if (discountedPrice <= 0) {
            throw new DomainError('Discounted price must be positive');
        }

        if (discountedPrice >= this.unitPrice) {
            throw new DomainError('Discounted price must be less than original price');
        }

        return new CartItem(
            this.id,
            this.cartId,
            this.announceId,
            this.quantity,
            discountedPrice,
            couponId,
            this.createdAt,
            new Date()
        );
    }

    removeCoupon(originalPrice: number): CartItem {
        if (originalPrice <= 0) {
            throw new DomainError('Original price must be positive');
        }

        return new CartItem(
            this.id,
            this.cartId,
            this.announceId,
            this.quantity,
            originalPrice,
            null,
            this.createdAt,
            new Date()
        );
    }

    // Getters calculés
    get totalPrice(): number {
        return this.unitPrice * this.quantity;
    }

    get unitPriceInFCFA(): number {
        return this.unitPrice / 100; // Convert cents to FCFA
    }

    get totalPriceInFCFA(): number {
        return this.totalPrice / 100; // Convert cents to FCFA
    }

    get hasCoupon(): boolean {
        return this.couponId !== null;
    }

    // Vérifications d'état
    isValidForOrder(): boolean {
        return this.quantity > 0 &&
            this.unitPrice > 0 &&
            this.announceId.trim().length > 0;
    }

    // Méthodes de comparaison
    isSameItem(other: CartItem): boolean {
        return this.announceId === other.announceId &&
            this.couponId === other.couponId;
    }

    // Calculer la remise si un coupon est appliqué
    getDiscountAmount(originalPrice: number): number {
        if (!this.hasCoupon) {
            return 0;
        }

        return Math.max(0, originalPrice - this.unitPrice);
    }

    getDiscountPercentage(originalPrice: number): number {
        if (!this.hasCoupon || originalPrice <= 0) {
            return 0;
        }

        const discount = this.getDiscountAmount(originalPrice);
        return Math.round((discount / originalPrice) * 100);
    }
}