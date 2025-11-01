import { CommandValidationError } from '../../../../domain/errors/domain.error';

export class RemoveCartItemCommand {
    constructor(
        public readonly buyerId: string,
        public readonly announceId: string,
        public readonly couponId?: string // Pour identifier l'item exact si plusieurs avec même announce
    ) {
        this.validate();
    }

    private validate(): void {
        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new CommandValidationError('Buyer ID is required');
        }

        if (!this.announceId || this.announceId.trim().length === 0) {
            throw new CommandValidationError('Announce ID is required');
        }
    }
}