export class CloseDisputeByAgreementCommand {
    constructor(
        public readonly disputeId: string,
        public readonly buyerId: string
    ) { }
}
