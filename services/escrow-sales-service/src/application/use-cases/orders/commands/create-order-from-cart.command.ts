export class CreateOrderFromCartCommand {
    constructor(
        public readonly buyerId: string,
        public readonly buyerPhone: string,
        public readonly buyerEmail: string,
        public readonly relayPointId: string,
        public readonly buyerAddressId: string,
        public readonly calculatedRoutesId: string,
        public readonly selectedRouteIds: Record<string, string> // { "sellerId": "routeId" }
    ) { }
}