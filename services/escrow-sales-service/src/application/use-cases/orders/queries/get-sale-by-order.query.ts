export class GetSaleByOrderQuery {
    constructor(
        public readonly sellerId: string,
        public readonly orderId: string
    ) { }
}
