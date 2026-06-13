import { OrderItem } from './order-item.entity';
import { DomainError } from '../errors/domain.error';

export class Order {
    constructor(
        public readonly id: string,
        public readonly buyerId: string,
        public readonly totalAmount: number, // En centimes FCFA
        public readonly buyerPhone: string,
        public readonly buyerEmail: string,
        public readonly fulfillmentMode: 'MANUAL' | 'LOGISTICS' = 'LOGISTICS',
        public readonly relayPointId: string | null = null,
        public readonly status: string = 'PENDING',
        public readonly items: OrderItem[] = [],
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date(),
        // ✅ NOUVEAUX CHAMPS (optionnels pour compatibilité avec les anciennes instances)
        public readonly buyerAddressId?: string | null,
        public readonly calculatedRoutesId?: string | null,
        public readonly selectedRoutes?: string,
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

        if (this.buyerPhone?.trim()) {
            if (!/^\+?[1-9]\d{1,14}$/.test(this.buyerPhone.trim())) {
                throw new DomainError('Order must have a valid buyer phone when provided');
            }
        }

        if (!this.buyerEmail || this.buyerEmail.trim().length === 0) {
            throw new DomainError('Order must have a valid buyer email');
        }

        if (this.fulfillmentMode !== 'MANUAL' && this.fulfillmentMode !== 'LOGISTICS') {
            throw new DomainError('Order must have a valid fulfillment mode');
        }

        if (this.fulfillmentMode === 'LOGISTICS' && (!this.relayPointId || this.relayPointId.trim().length === 0)) {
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
            const total = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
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

    get isPartiallyShipped(): boolean {
        return this.status === 'PARTIALLY_SHIPPED';
    }

    get isPartiallyDelivered(): boolean {
        return this.status === 'PARTIALLY_DELIVERED';
    }

    get isFullyDelivered(): boolean {
        return this.status === 'FULLY_DELIVERED';
    }

    get isCompleted(): boolean {
        return this.status === 'COMPLETED';
    }

    get isManualFulfillment(): boolean {
        return this.fulfillmentMode === 'MANUAL';
    }

    get isLogisticsFulfillment(): boolean {
        return this.fulfillmentMode === 'LOGISTICS';
    }

    get isCancelled(): boolean {
        return this.status === 'CANCELLED';
    }

    get isDisputed(): boolean {
        return this.status === 'DISPUTED';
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
            this.fulfillmentMode,
            this.relayPointId,
            'PAYMENT_REQUESTED',
            this.items,
            this.createdAt,
            new Date(),
            this.buyerAddressId,
            this.calculatedRoutesId,
            this.selectedRoutes,
            this.itemsTotalAmount,
            this.totalLogisticsCost
        );
    }

    confirmPayment(): Order {
        // Un paiement réellement encaissé fait foi. On autorise la confirmation
        // depuis PAYMENT_REQUESTED (cas nominal) mais aussi depuis PENDING : si le
        // paiement a été initié au provider et résolu en succès (ex : par le
        // status-check scheduler) alors que la transition PAYMENT_REQUESTED a été
        // manquée (erreur/timeout du RPC d'initiation), on doit pouvoir confirmer
        // au lieu de laisser la commande bloquée en attente.
        if (!this.isPaymentRequested && !this.isPending) {
            throw new DomainError('Can only confirm payment for pending or payment-requested orders');
        }

        return this.withStatus('PAYMENT_CONFIRMED');
    }

    markAsPartiallyShipped(): Order {
        if (!this.isLogisticsFulfillment) {
            throw new DomainError('Can only mark as partially shipped for logistics orders');
        }

        if (!this.isPaymentConfirmed) {
            throw new DomainError('Can only mark as partially shipped after payment confirmation');
        }

        return this.withStatus('PARTIALLY_SHIPPED');
    }

    markAsPartiallyDelivered(): Order {
        if (!this.isLogisticsFulfillment) {
            throw new DomainError('Can only mark as partially delivered for logistics orders');
        }

        if (!this.isPaymentConfirmed && !this.isPartiallyShipped) {
            throw new DomainError('Can only mark as partially delivered after shipment has started');
        }

        return this.withStatus('PARTIALLY_DELIVERED');
    }

    markAsFullyDelivered(): Order {
        if (!this.isLogisticsFulfillment) {
            throw new DomainError('Can only mark as fully delivered for logistics orders');
        }

        if (!this.isPaymentConfirmed && !this.isPartiallyShipped && !this.isPartiallyDelivered) {
            throw new DomainError('Can only mark as fully delivered after payment confirmation');
        }

        return this.withStatus('FULLY_DELIVERED');
    }

    complete(): Order {
        if (this.isManualFulfillment && this.isPaymentConfirmed) {
            return this.withStatus('COMPLETED');
        }

        if (!this.isFullyDelivered) {
            throw new DomainError('Can only complete a fully delivered order');
        }

        return this.withStatus('COMPLETED');
    }

    cancel(): Order {
        if (this.isPaymentConfirmed || this.isCompleted) {
            throw new DomainError('Cannot cancel confirmed or completed orders');
        }

        return this.withStatus('CANCELLED');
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
        fulfillmentMode: 'MANUAL' | 'LOGISTICS',
        relayPointId: string | null,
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
            fulfillmentMode,
            relayPointId,
            'PENDING',
            orderItems
        );
    }

    private withStatus(status: string): Order {
        return new Order(
            this.id,
            this.buyerId,
            this.totalAmount,
            this.buyerPhone,
            this.buyerEmail,
            this.fulfillmentMode,
            this.relayPointId,
            status,
            this.items,
            this.createdAt,
            new Date(),
            this.buyerAddressId,
            this.calculatedRoutesId,
            this.selectedRoutes,
            this.itemsTotalAmount,
            this.totalLogisticsCost
        );
    }
}
