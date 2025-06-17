export class StartPaymentRequestCommand {
    constructor(
        public readonly orderId: string,
        public readonly buyerId: string // Pour vérifier l'autorisation
    ) { }
}