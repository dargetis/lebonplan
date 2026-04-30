import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { AddDisputeUpdateCommand as AddUpdateCommand } from './add-update.command';
import { DisputeRepository, Dispute } from '../../../ports/dispute.repository';
import { DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

@Injectable()
export class AddUpdateUseCase {
    constructor(
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(command: AddUpdateCommand): Promise<Result<Dispute>> {
        try {
            const dispute = await this.disputeRepository.findById(command.disputeId);
            if (!dispute) {
                return Result.failure('Dispute not found');
            }

            if (dispute.status === 'RESOLVED_REFUND' || dispute.status === 'RESOLVED_NORMAL') {
                return Result.failure('Cannot add updates to a resolved dispute');
            }

            const isParticipant =
                command.actorRole === 'admin' ||
                dispute.buyerId === command.actorId ||
                dispute.sellerId === command.actorId;

            if (!isParticipant) {
                return Result.failure('Access denied');
            }

            // Determine the actual role from the dispute context
            const role = command.actorRole === 'admin' ? 'admin'
                : dispute.buyerId === command.actorId ? 'buyer'
                : dispute.sellerId === command.actorId ? 'seller'
                : command.actorRole;

            const updated = await this.disputeRepository.appendUpdate(command.disputeId, {
                actorId: command.actorId,
                role,
                richText: command.richText,
                createdAt: new Date().toISOString()
            });

            return Result.success(updated);
        } catch (error) {
            this.logger.error('Error adding update to dispute', error as Error, { disputeId: command.disputeId });
            return Result.failure('An unexpected error occurred');
        }
    }
}
