import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { StorageRegistry, STORAGE } from '@lebonplan/shared-storage';

import { Result } from '../../../common/result';
import { GetDisputeQuery } from './get-dispute.query';
import { DisputeRepository, Dispute } from '../../../ports/dispute.repository';
import { DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

@Injectable()
export class GetDisputeUseCase {
    constructor(
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        @Inject(STORAGE) private readonly storage: StorageRegistry,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetDisputeQuery): Promise<Result<Dispute>> {
        try {
            const dispute = await this.disputeRepository.findById(query.disputeId);
            if (!dispute) {
                return Result.failure('Dispute not found');
            }

            const hasAccess =
                query.requesterRole === 'admin' ||
                dispute.buyerId === query.requesterId ||
                dispute.sellerId === query.requesterId;

            if (!hasAccess) {
                return Result.failure('Access denied');
            }

            return Result.success(dispute);
        } catch (error) {
            this.logger.error('Error getting dispute', error as Error, { disputeId: query.disputeId });
            return Result.failure('An unexpected error occurred');
        }
    }

    async getByEscrowId(
        escrowId: string,
        requesterId: string,
        requesterRole: 'buyer' | 'seller' | 'admin'
    ): Promise<Result<Dispute>> {
        try {
            const dispute = await this.disputeRepository.findByEscrowId(escrowId);
            if (!dispute) {
                return Result.failure('No dispute found for this escrow');
            }

            const hasAccess =
                requesterRole === 'admin' ||
                dispute.buyerId === requesterId ||
                dispute.sellerId === requesterId;

            if (!hasAccess) {
                return Result.failure('Access denied');
            }

            return Result.success(dispute);
        } catch (error) {
            this.logger.error('Error getting dispute by escrowId', error as Error, { escrowId });
            return Result.failure('An unexpected error occurred');
        }
    }

    async getEvidencePresignedUrl(
        disputeId: string,
        evidenceIndex: number,
        requesterId: string,
        requesterRole: 'buyer' | 'seller' | 'admin'
    ): Promise<Result<string>> {
        try {
            const dispute = await this.disputeRepository.findById(disputeId);
            if (!dispute) {
                return Result.failure('Dispute not found');
            }

            const hasAccess =
                requesterRole === 'admin' ||
                dispute.buyerId === requesterId ||
                dispute.sellerId === requesterId;

            if (!hasAccess) {
                return Result.failure('Access denied');
            }

            const evidence = dispute.evidences[evidenceIndex];
            if (!evidence) {
                return Result.failure('Evidence not found');
            }

            const disk = this.storage.disk('disputes-evidence');
            if (!disk.temporaryUrl) {
                return Result.failure('Temporary URLs are not supported by this storage driver');
            }

            const url = await disk.temporaryUrl(evidence.url, 3600);
            return Result.success(url);
        } catch (error) {
            this.logger.error('Error getting evidence presigned URL', error as Error, { disputeId, evidenceIndex });
            return Result.failure('An unexpected error occurred');
        }
    }
}
