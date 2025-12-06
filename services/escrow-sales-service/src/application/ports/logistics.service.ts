export interface CalculatedRoutesResponse {
    routes: Array<{
        routeId: string;
        sellerId: string;
        steps: any[];
        weightKg: number;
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
        selectedRouteIds: Record<string, string>
    ): Promise<number>;
}


