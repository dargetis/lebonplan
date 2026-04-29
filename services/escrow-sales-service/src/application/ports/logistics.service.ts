export interface CalculatedRoutesResponse {
    routes: Array<{
        routeId: string;
        sellerId: string;
        depositCity: string;
        steps: any[];
        weightGrams: number;
        buyerPriceFCFA: number;
        sellerPriceFCFA: number;
        estimatedDays: number;
        metadata?: any;
    }>;
}

export interface LogisticsService {
    /**
     * Get calculated routes by ID
     * Retrieves stored calculated routes with their prices
     */
    getCalculatedRoutes(calculatedRoutesId: string): Promise<CalculatedRoutesResponse>;

    /**
     * Calculate total logistics cost from stored routes
     * Logistics Service is the owner of this business logic
     */
    calculateLogisticsCost(
        calculatedRoutesId: string,
        selectedRoutes: Array<{ sellerId: string; depositCity: string; routeId: string }>
    ): Promise<number>;
}


