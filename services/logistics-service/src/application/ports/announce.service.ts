export interface AnnounceInfo {
    id: string;
    sellerId: string;
    title: string;
    price: number; // Prix en centimes FCFA
    isAvailable: boolean;
    categoryId: string;
    dimensions?: {
        weightKg?: number;      // Poids en kilogrammes (comme dans le DTO)
        lengthCm?: number;      // Longueur en centimètres
        thicknessCm?: number;   // Épaisseur en centimètres
    };
    sellerDepositRelayPointIds?: string[]; // Points de dépôt configurés par le vendeur
}

export interface AnnounceService {
    getAnnounceById(announceId: string): Promise<AnnounceInfo | null>;
    getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]>;
}
