export class ConfirmPaymentCommand {
    constructor(
        public readonly orderId: string,
        public readonly paymentId: string,
        public readonly paymentProof: any // Données de vérification du paiement
    ) { }
}