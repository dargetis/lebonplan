import { QueryValidationError } from '../../../../domain/errors/domain.error';

export class GetUserNegotiationsQuery {
    constructor(
        public readonly userId: string
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.userId || this.userId.trim().length === 0) {
            throw new QueryValidationError('User ID is required');
        }
    }
}