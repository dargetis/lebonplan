import { QueryValidationError } from '../../../../domain/errors/domain.error';

export class GetNegotiationStatusQuery {
    constructor(
        public readonly announceId: string,
        public readonly buyerId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new QueryValidationError('Announce ID is required');
        }

        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new QueryValidationError('Buyer ID is required');
        }
    }
}