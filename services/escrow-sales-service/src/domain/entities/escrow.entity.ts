import { DomainError } from '../errors/domain.error';

export class Escrow {
    constructor(
        public readonly id: string,
        public readonly orderId: string,
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly amount: number,
        public readonly status: string = 'PENDING',
        public readonly deliveryIds: string[] = [],
        public readonly fundsLockedAt?: Date,
        public readonly underReviewAt?: Date,
        public readonly readyForSettlementAt?: Date,
        public readonly settlementStartedAt?: Date,
        public readonly settledAt?: Date,
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date(),
        public readonly disputeRefundAmount?: number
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

        if (this.buyerId === this.sellerId) {
            throw new DomainError('Buyer and seller cannot be the same person');
        }
    }

    get amountInFCFA(): number {
        return this.amount / 100;
    }

    get isPending(): boolean {
        return this.status === 'PENDING';
    }

    get isFundsLocked(): boolean {
        return this.status === 'FUNDS_LOCKED';
    }

    get isShipped(): boolean {
        return this.status === 'SHIPPED';
    }

    get isPartiallyDelivered(): boolean {
        return this.status === 'PARTIALLY_DELIVERED';
    }

    get isDelivered(): boolean {
        return this.status === 'DELIVERED';
    }

    get isUnderReview(): boolean {
        return this.status === 'UNDER_REVIEW';
    }

    get isReadyForSettlement(): boolean {
        return this.status === 'READY_FOR_SETTLEMENT';
    }

    get isSettlementInProgress(): boolean {
        return this.status === 'SETTLEMENT_IN_PROGRESS';
    }

    get isSettled(): boolean {
        return this.status === 'SETTLED';
    }

    get isDispute(): boolean {
        return this.status === 'DISPUTE';
    }

    get isRefunded(): boolean {
        return this.status === 'REFUNDED';
    }

    lockFunds(): Escrow {
        if (!this.isPending) {
            throw new DomainError('Can only lock funds for pending escrows');
        }

        return this.copy({
            status: 'FUNDS_LOCKED',
            fundsLockedAt: new Date(),
        });
    }

    /**
     * Ajoute un deliveryId à la liste (idempotent — pas de doublon).
     * Remplace l'ancien assignShipping(shippingId) 1:1.
     */
    addDeliveryId(deliveryId: string): Escrow {
        if (this.deliveryIds.includes(deliveryId)) {
            return this;
        }
        return this.copy({
            deliveryIds: [...this.deliveryIds, deliveryId],
        });
    }

    markAsShipped(): Escrow {
        if (!this.isFundsLocked) {
            throw new DomainError('Can only mark as shipped when funds are locked');
        }

        return this.copy({
            status: 'SHIPPED',
        });
    }

    markAsPartiallyDelivered(): Escrow {
        if (!this.isShipped && !this.isPartiallyDelivered) {
            throw new DomainError('Can only mark as partially delivered when shipped or already partially delivered');
        }

        return this.copy({
            status: 'PARTIALLY_DELIVERED',
        });
    }

    markAsDelivered(): Escrow {
        if (!this.isShipped && !this.isPartiallyDelivered) {
            throw new DomainError('Can only mark as delivered when shipped or partially delivered');
        }

        return this.copy({
            status: 'DELIVERED',
        });
    }

    startReview(): Escrow {
        if (!this.isDelivered) {
            throw new DomainError('Can only start review after delivery');
        }

        return this.copy({
            status: 'UNDER_REVIEW',
            underReviewAt: new Date(),
        });
    }

    markReadyForSettlement(): Escrow {
        if (!this.isUnderReview && !this.isDispute) {
            throw new DomainError('Can only mark escrow ready for settlement after review or dispute resolution');
        }

        return this.copy({
            status: 'READY_FOR_SETTLEMENT',
            readyForSettlementAt: new Date(),
        });
    }

    confirmManualDelivery(): Escrow {
        if (!this.isFundsLocked && !this.isReadyForSettlement && !this.isSettlementInProgress && !this.isSettled) {
            throw new DomainError('Can only confirm manual delivery when funds are locked or settlement has already started');
        }

        if (this.isReadyForSettlement || this.isSettlementInProgress || this.isSettled) {
            return this;
        }

        return this.copy({
            status: 'READY_FOR_SETTLEMENT',
            readyForSettlementAt: new Date(),
        });
    }

    markSettlementInProgress(): Escrow {
        if (!this.isReadyForSettlement) {
            throw new DomainError('Can only start settlement from ready-for-settlement escrows');
        }

        return this.copy({
            status: 'SETTLEMENT_IN_PROGRESS',
            settlementStartedAt: new Date(),
        });
    }

    settle(): Escrow {
        if (!this.isSettlementInProgress && !this.isReadyForSettlement && !this.isDispute) {
            throw new DomainError('Can only settle escrows already ready, in settlement progress, or in dispute (partial refund)');
        }

        return this.copy({
            status: 'SETTLED',
            settledAt: new Date(),
        });
    }

    createDispute(): Escrow {
        if (!this.isUnderReview) {
            throw new DomainError('Can only open a dispute during the review window (UNDER_REVIEW) — all deliveries must be received first');
        }

        return this.copy({
            status: 'DISPUTE',
        });
    }

    refund(): Escrow {
        if (!this.isDispute && !this.isFundsLocked && !this.isUnderReview && !this.isReadyForSettlement) {
            throw new DomainError('Can only refund disputed, funds-locked or settlement-pending escrows');
        }

        return this.copy({
            status: 'REFUNDED',
        });
    }

    canBeShipped(): boolean {
        return this.isFundsLocked;
    }

    canBeDelivered(): boolean {
        return this.isShipped || this.isPartiallyDelivered;
    }

    canStartReview(): boolean {
        return this.isDelivered;
    }

    canBeMarkedReadyForSettlement(): boolean {
        return this.isUnderReview;
    }

    canStartSettlement(): boolean {
        return this.isReadyForSettlement;
    }

    canBeSettled(): boolean {
        return this.isSettlementInProgress || this.isReadyForSettlement;
    }

    canCreateDispute(): boolean {
        return !this.isSettled && !this.isRefunded;
    }

    hasDeliveries(): boolean {
        return this.deliveryIds.length > 0;
    }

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

    setDisputeRefundAmount(refundAmount: number): Escrow {
        return this.copy({ disputeRefundAmount: refundAmount });
    }

    private copy(overrides: {
        status?: string;
        deliveryIds?: string[];
        fundsLockedAt?: Date;
        underReviewAt?: Date;
        readyForSettlementAt?: Date;
        settlementStartedAt?: Date;
        settledAt?: Date;
        disputeRefundAmount?: number;
    }): Escrow {
        return new Escrow(
            this.id,
            this.orderId,
            this.buyerId,
            this.sellerId,
            this.amount,
            overrides.status ?? this.status,
            overrides.deliveryIds ?? this.deliveryIds,
            overrides.fundsLockedAt ?? this.fundsLockedAt,
            overrides.underReviewAt ?? this.underReviewAt,
            overrides.readyForSettlementAt ?? this.readyForSettlementAt,
            overrides.settlementStartedAt ?? this.settlementStartedAt,
            overrides.settledAt ?? this.settledAt,
            this.createdAt,
            new Date(),
            overrides.disputeRefundAmount ?? this.disputeRefundAmount
        );
    }
}
