import { NegotiationCoupon } from '../../domain/entities/negotiation-coupon.entity';

// Interface existante pour AddToCartUseCase (GARDER INTACTE)
export interface CouponInfo {
    id: string;
    code: string;
    announceId: string;
    sellerId: string;
    buyerId: string;
    discountAmount: number; // Discount in FCFA cents
    finalPrice: number; // Final price in FCFA cents
    expiresAt: Date;
    isActive: boolean;
}

// Interface unifiée combinant l'ancien et le nouveau
export interface CouponRepository {
    // === MÉTHODES EXISTANTES (pour AddToCartUseCase) ===
    findById(couponId: string): Promise<CouponInfo | null>;
    findByCode(code: string): Promise<CouponInfo | null>;
    isCouponValid(couponId: string, buyerId: string, announceId: string): Promise<boolean>;

    // === NOUVELLES MÉTHODES (pour NegotiationCouponUseCase) ===
    // Retournent des entités domain complètes
    findDomainById(couponId: string): Promise<NegotiationCoupon | null>;
    findDomainByCode(code: string): Promise<NegotiationCoupon | null>;
    findByNegotiationId(negotiationId: string): Promise<NegotiationCoupon | null>;
    findByNegotiationIds(negotiationIds: string[]): Promise<NegotiationCoupon[]>;
    findActiveByNegotiationId(negotiationId: string): Promise<NegotiationCoupon | null>;
    save(coupon: NegotiationCoupon): Promise<NegotiationCoupon>;
    markAsUsed(couponId: string): Promise<void>;
    markAsCancelled(couponId: string): Promise<void>;
}
