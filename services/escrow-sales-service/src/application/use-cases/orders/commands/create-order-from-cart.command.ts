export class CreateOrderFromCartCommand {
    constructor(
        public readonly buyerId: string,
        public readonly buyerPhone: string,
        public readonly buyerEmail: string,
        public readonly relayPointId: string
    ) { }
}