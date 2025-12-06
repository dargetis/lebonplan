import { OrderItem } from './order-item.entity';
import { DomainError } from '../errors/domain.error';

export class Order {
    constructor(
        public readonly id: string,
        public readonly buyerId: string,
        public readonly totalAmount: number, // En centimes FCFA
        public readonly buyerPhone: string,
        public readonly buyerEmail: string,
        public readonly relayPointId: string,
        public readonly status: string = 'PENDING',
        public readonly items: OrderItem[] = [],
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date(),
        // ✅ NOUVEAUX CHAMPS (optionnels pour compatibilité avec les anciennes instances)
        public readonly buyerAddressId?: string,
        public readonly calculatedRoutesId?: string,
        public readonly selectedRouteIds?: string,
        public readonly itemsTotalAmount?: number,
        public readonly totalLogisticsCost?: number
    ) {
        this.validateOrder();
    }

    private validateOrder(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new DomainError('Order must have a valid ID');
        }

        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new DomainError('Order must have a valid buyer ID');
        }

        if (this.totalAmount <= 0) {
            throw new DomainError('Order total amount must be positive');
        }

        if (!this.buyerPhone || this.buyerPhone.trim().length === 0) {
            throw new DomainError('Order must have a valid buyer phone');
        }

        if (!this.buyerEmail || this.buyerEmail.trim().length === 0) {
            throw new DomainError('Order must have a valid buyer email');
        }

        if (!this.relayPointId || this.relayPointId.trim().length === 0) {
            throw new DomainError('Order must have a valid relay point ID');
        }

        if (this.items.length === 0) {
            throw new DomainError('Order must have at least one item');
        }
    }

    // Getters calculés
    get totalAmountInFCFA(): number {
        return this.totalAmount / 100;
    }

    get totalItems(): number {
        return this.items.reduce((total, item) => total + item.quantity, 0);
    }

    get uniqueSellers(): string[] {
        const sellers = new Set(this.items.map(item => item.sellerId));
        return Array.from(sellers);
    }

    get sellerItemsMap(): Map<string, OrderItem[]> {
        const sellerMap = new Map<string, OrderItem[]>();

        this.items.forEach(item => {
            if (!sellerMap.has(item.sellerId)) {
                sellerMap.set(item.sellerId, []);
            }
            sellerMap.get(item.sellerId)!.push(item);
        });

        return sellerMap;
    }

    get totalAmountBySeller(): Map<string, number> {
        const sellerAmounts = new Map<string, number>();

        this.sellerItemsMap.forEach((items, sellerId) => {
            const total = items.reduce((sum, item) => sum + item.totalPrice, 0);
            sellerAmounts.set(sellerId, total);
        });

        return sellerAmounts;
    }

    // Méthodes d'état
    get isPending(): boolean {
        return this.status === 'PENDING';
    }

    get isPaymentRequested(): boolean {
        return this.status === 'PAYMENT_REQUESTED';
    }

    get isPaymentConfirmed(): boolean {
        return this.status === 'PAYMENT_CONFIRMED';
    }

    get isCompleted(): boolean {
        return this.status === 'COMPLETED';
    }

    get isCancelled(): boolean {
        return this.status === 'CANCELLED';
    }

    // Méthodes métier
    requestPayment(): Order {
        if (!this.isPending) {
            throw new DomainError('Can only request payment for pending orders');
        }

        return new Order(
            this.id,
            this.buyerId,
            this.totalAmount,
            this.buyerPhone,
            this.buyerEmail,
            this.relayPointId,
            'PAYMENT_REQUESTED',
            this.items,
            this.createdAt,
            new Date(),
            this.buyerAddressId,
            this.calculatedRoutesId,
            this.selectedRouteIds,
            this.itemsTotalAmount,
            this.totalLogisticsCost
        );
    }

    confirmPayment(): Order {
        if (!this.isPaymentRequested) {
            throw new DomainError('Can only confirm payment for payment-requested orders');
        }

        return new Order(
            this.id,
            this.buyerId,
            this.totalAmount,
            this.buyerPhone,
            this.buyerEmail,
            this.relayPointId,
            'PAYMENT_CONFIRMED',
            this.items,
            this.createdAt,
            new Date(),
            this.buyerAddressId,
            this.calculatedRoutesId,
            this.selectedRouteIds,
            this.itemsTotalAmount,
            this.totalLogisticsCost
        );
    }

    cancel(): Order {
        if (this.isPaymentConfirmed || this.isCompleted) {
            throw new DomainError('Cannot cancel confirmed or completed orders');
        }

        return new Order(
            this.id,
            this.buyerId,
            this.totalAmount,
            this.buyerPhone,
            this.buyerEmail,
            this.relayPointId,
            'CANCELLED',
            this.items,
            this.createdAt,
            new Date(),
            this.buyerAddressId,
            this.calculatedRoutesId,
            this.selectedRouteIds,
            this.itemsTotalAmount,
            this.totalLogisticsCost
        );
    }

    // Validation business
    canBeProcessed(): boolean {
        return this.isPaymentConfirmed && this.items.length > 0;
    }

    // Méthode statique pour créer depuis un panier
    static fromCart(
        id: string,
        buyerId: string,
        buyerPhone: string,
        buyerEmail: string,
        relayPointId: string,
        cartItems: any[] // CartItem[] avec infos enrichies
    ): Order {
        if (cartItems.length === 0) {
            throw new DomainError('Cannot create order from empty cart');
        }

        // Convertir CartItems en OrderItems
        const orderItems = cartItems.map(cartItem =>
            OrderItem.fromCartItem(cartItem)
        );

        // Calculer le montant total
        const totalAmount = orderItems.reduce((sum, item) => sum + item.totalPrice, 0);

        return new Order(
            id,
            buyerId,
            totalAmount,
            buyerPhone,
            buyerEmail,
            relayPointId,
            'PENDING',
            orderItems
        );
    }
}