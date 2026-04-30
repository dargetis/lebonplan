export class OpenDisputeCommand {
    constructor(
        public readonly escrowId: string,
        public readonly buyerId: string,
        public readonly description: string
    ) { }
}
