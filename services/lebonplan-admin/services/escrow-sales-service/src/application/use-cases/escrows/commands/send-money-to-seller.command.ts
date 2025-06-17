export class SendMoneyToSellerCommand {
    constructor(
        public readonly escrowId: string,
        public readonly reason: string,
        public readonly metadata?: any
    ) { }
}