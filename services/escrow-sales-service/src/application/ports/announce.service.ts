export interface AnnounceInfo {
    id: string;
    sellerId: string;
    title: string;
    price: number; // Price in FCFA cents
    isAvailable: boolean;
    stockQuantity: number; // Quantité disponible en stock
    categoryId: string;
    priceDisplayMode?: string;
    pricingRefs?: Array<Record<string, unknown>>;
}

export interface AnnounceService {
    getAnnounceById(announceId: string): Promise<AnnounceInfo | null>;
    isAnnounceAvailable(announceId: string): Promise<boolean>;
    getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]>;
    decrementStockBatch(items: Array<{ announceId: string; quantity: number }>): Promise<void>;
}
