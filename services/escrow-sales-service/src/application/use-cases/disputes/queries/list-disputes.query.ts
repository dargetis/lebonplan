export class ListDisputesQuery {
    constructor(
        public readonly status?: string,
        public readonly buyerId?: string,
        public readonly sellerId?: string,
        public readonly orderId?: string,
        public readonly page: number = 1,
        public readonly limit: number = 20
    ) { }
}
