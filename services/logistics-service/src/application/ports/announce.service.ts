export interface AnnounceInfo {
    id: string;
    sellerId: string;
    title: string;
    price: number; // Prix en centimes FCFA
    isAvailable: boolean;
    categoryId: string;
    city: string; // Ville de l'annonce (obligatoire)
    depositAddressId: string; // Adresse de dépôt du vendeur (obligatoire)
    preferredRelayPointIds: string[]; // Points relais préférés (obligatoire)
    dimensions?: {
        weightKg?: number;      // Poids en kilogrammes (comme dans le DTO)
        lengthCm?: number;      // Longueur en centimètres
        thicknessCm?: number;   // Épaisseur en centimètres
    };
}

export interface AnnounceService {
    getAnnounceById(announceId: string): Promise<AnnounceInfo | null>;
    getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]>;
}
