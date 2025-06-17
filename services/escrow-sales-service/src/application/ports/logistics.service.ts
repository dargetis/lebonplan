export interface CreateShippingRequest {
    escrowId: string;
    orderId: string;
    sellerId: string;
    buyerId: string;
    relayPointId: string;
}

export interface CreateShippingResponse {
    shippingId: string;
    escrowId: string;
    orderId: string;
    status: string;
    trackingNumber?: string;
    estimatedDeliveryDate?: Date;
    message: string;
}

export interface LogisticsService {
    /**
     * Créer une demande de livraison dans le service Logistics
     */
    createShippingRequest(request: CreateShippingRequest): Promise<CreateShippingResponse>;

    /**
     * Récupérer le statut d'une livraison
     */
    getShippingStatus(shippingId: string): Promise<any>;

    /**
     * Vérifier la disponibilité du service
     */
    isAvailable(): Promise<boolean>;
}