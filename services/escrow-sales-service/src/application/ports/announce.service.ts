export interface AnnounceInfo {
    id: string;
    sellerId: string;
    title: string;
    price: number; // Price in FCFA cents
    isAvailable: boolean;
    categoryId: string;
}

export interface AnnounceService {
    getAnnounceById(announceId: string): Promise<AnnounceInfo | null>;
    isAnnounceAvailable(announceId: string): Promise<boolean>;
    getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]>;
}