export class ResolveDisputeCommand {
    constructor(
        public readonly disputeId: string,
        public readonly adminId: string,
        public readonly resolution: 'REFUND' | 'PARTIAL_REFUND' | 'NORMAL',
        public readonly refundAmount?: number,
        public readonly resolutionNote?: string
    ) { }
}
