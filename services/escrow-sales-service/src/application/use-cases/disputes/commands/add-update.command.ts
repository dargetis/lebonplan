export class AddDisputeUpdateCommand {
    constructor(
        public readonly disputeId: string,
        public readonly actorId: string,
        public readonly actorRole: 'buyer' | 'seller' | 'admin',
        public readonly richText: string
    ) { }
}
