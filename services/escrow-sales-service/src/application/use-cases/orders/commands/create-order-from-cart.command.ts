export class CreateOrderFromCartCommand {
    constructor(
        public readonly buyerId: string,
        public readonly buyerPhone: string,
        public readonly buyerEmail: string,
        public readonly fulfillmentMode: 'MANUAL' | 'LOGISTICS',
        public readonly relayPointId: string | null,
        public readonly buyerAddressId: string | null,
        public readonly calculatedRoutesId: string | null,
        public readonly selectedRoutes: Array<{ sellerId: string; depositCity: string; routeId: string }>
    ) { }
}
