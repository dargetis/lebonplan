export class CreateEscrowCommand {
    constructor(
        public readonly orderId: string,
        public readonly buyerId: string,
        public readonly sellerId: string,
        public readonly amount: number // En centimes FCFA
    ) { }
}