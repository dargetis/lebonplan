export class ConfirmShippingCommand {
    constructor(
        public readonly escrowId: string,
        public readonly shippingId: string,
        public readonly trackingNumber: string,
        public readonly shippedAt: Date,
        public readonly transporterName?: string,
        public readonly estimatedDeliveryDate?: Date
    ) { }
}