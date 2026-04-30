export class RequestModeratorCommand {
    constructor(
        public readonly disputeId: string,
        public readonly requesterId: string,
        public readonly requesterRole: 'buyer' | 'seller'
    ) { }
}
