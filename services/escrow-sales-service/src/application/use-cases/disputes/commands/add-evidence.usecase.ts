import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { StorageRegistry, STORAGE } from '@lebonplan/shared-storage';
import { v4 as uuidv4 } from 'uuid';

import { Result } from '../../../common/result';
import { AddDisputeEvidenceCommand as AddEvidenceCommand } from './add-evidence.command';
import { DisputeRepository, Dispute } from '../../../ports/dispute.repository';
import { DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

@Injectable()
export class AddEvidenceUseCase {
    constructor(
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        @Inject(STORAGE) private readonly storage: StorageRegistry,
        private readonly logger: LoggerService
    ) { }

    async execute(command: AddEvidenceCommand): Promise<Result<Dispute>> {
        try {
            const dispute = await this.disputeRepository.findById(command.disputeId);
            if (!dispute) {
                return Result.failure('Dispute not found');
            }

            if (dispute.status === 'RESOLVED_REFUND' || dispute.status === 'RESOLVED_NORMAL') {
                return Result.failure('Cannot add evidence to a resolved dispute');
            }

            const isParticipant =
                command.actorRole === 'admin' ||
                dispute.buyerId === command.actorId ||
                dispute.sellerId === command.actorId;

            if (!isParticipant) {
                return Result.failure('Access denied');
            }

            const ext = command.file.originalname.includes('.')
                ? '.' + command.file.originalname.split('.').pop()!.toLowerCase()
                : '';
            const fileName = `${dispute.escrowId}/${uuidv4()}${ext}`;

            const disk = this.storage.disk('disputes-evidence');
            const stored = await disk.write(fileName, command.file.buffer, {
                contentType: command.file.mimetype
            });

            const updated = await this.disputeRepository.appendEvidence(command.disputeId, {
                url: stored.path,
                uploadedBy: command.actorId,
                uploadedAt: new Date().toISOString(),
                label: command.label
            });

            this.logger.info('Evidence added to dispute', {
                disputeId: command.disputeId,
                uploadedBy: command.actorId,
                path: stored.path
            });

            return Result.success(updated);
        } catch (error) {
            this.logger.error('Error adding evidence', error as Error, { disputeId: command.disputeId });
            return Result.failure('An unexpected error occurred');
        }
    }
}
