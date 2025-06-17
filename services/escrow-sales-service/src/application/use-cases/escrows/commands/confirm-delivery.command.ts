export class ConfirmDeliveryCommand {
    constructor(
        public readonly escrowId: string,
        public readonly shippingId: string,
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly deliveredAt: Date,
        public readonly confirmedBy: string,
        public readonly signature?: string,
        public readonly relayPointId?: string
    ) { }
}