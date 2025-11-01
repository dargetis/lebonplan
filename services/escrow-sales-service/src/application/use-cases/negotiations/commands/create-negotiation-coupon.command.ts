import { CommandValidationError } from '../../../../domain/errors/domain.error';

export class CreateNegotiationCouponCommand {
    constructor(
        public readonly negotiationId: string,
        public readonly sellerId: string,
        public readonly finalPrice: number // Prix final proposé en centimes FCFA
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.negotiationId || this.negotiationId.trim().length === 0) {
            throw new CommandValidationError('Negotiation ID is required');
        }

        if (!this.sellerId || this.sellerId.trim().length === 0) {
            throw new CommandValidationError('Seller ID is required');
        }

        if (this.finalPrice <= 0) {
            throw new CommandValidationError('Final price must be positive');
        }

        if (this.finalPrice > 999999999) {
            throw new CommandValidationError('Final price exceeds maximum allowed');
        }
    }
}