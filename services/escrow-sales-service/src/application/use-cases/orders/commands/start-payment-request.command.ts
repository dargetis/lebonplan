export class StartPaymentRequestCommand {
    constructor(
        public readonly orderId: string,
        public readonly buyerId: string, // Pour vérifier l'autorisation
        public readonly paymentPhone?: string,
        public readonly paymentMethod?: 'orange_money' | 'mtn_momo',
        public readonly walletAmountToApplyInCents?: number,
    ) { }
}
