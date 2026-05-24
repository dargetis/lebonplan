export class ConfirmDeliveryCommand {
    constructor(
        public readonly orderId: string,
        public readonly buyerId: string,
    ) { }
}
