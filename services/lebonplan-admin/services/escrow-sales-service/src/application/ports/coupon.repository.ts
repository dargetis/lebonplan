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

export interface CouponRepository {
    findById(couponId: string): Promise<CouponInfo | null>;
    findByCode(code: string): Promise<CouponInfo | null>;
    isCouponValid(couponId: string, buyerId: string, announceId: string): Promise<boolean>;
}