import { QueryValidationError } from '../../../../domain/errors/domain.error';

export class GetCartQuery {
    constructor(
        public readonly buyerId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new QueryValidationError('Buyer ID is required');
        }
    }
}