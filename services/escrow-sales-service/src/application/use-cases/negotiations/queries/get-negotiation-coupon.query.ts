import { QueryValidationError } from '../../../../domain/errors/domain.error';

export class GetNegotiationCouponQuery {
    constructor(
        public readonly negotiationId: string,
        public readonly userId: string // Pour vérifier l'autorisation (buyer ou seller)
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.negotiationId || this.negotiationId.trim().length === 0) {
            throw new QueryValidationError('Negotiation ID is required');
        }

        if (!this.userId || this.userId.trim().length === 0) {
            throw new QueryValidationError('User ID is required');
        }
    }
}