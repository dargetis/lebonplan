import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

import { Result } from '../../../common/result';
import { RequestModeratorCommand } from './request-moderator.command';
import { DisputeRepository, Dispute } from '../../../ports/dispute.repository';
import { DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

@Injectable()
export class RequestModeratorUseCase {
    constructor(
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    async execute(command: RequestModeratorCommand): Promise<Result<Dispute>> {
        try {
            const dispute = await this.disputeRepository.findById(command.disputeId);
            if (!dispute) {
                return Result.failure('Dispute not found');
            }

            if (dispute.status !== 'OPEN') {
                return Result.failure('A moderator can only be requested for an open dispute');
            }

            const isParticipant =
                dispute.buyerId === command.requesterId ||
                dispute.sellerId === command.requesterId;

            if (!isParticipant) {
                return Result.failure('Only the buyer or seller can request a moderator');
            }

            const now = new Date();
            const updated = await this.disputeRepository.update(command.disputeId, {
                status: 'MODERATOR_REQUESTED',
                moderatorRequestedAt: now
            });

            await this.kafkaProducer.emit(
                KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_MODERATOR_REQUESTED,
                {
                    disputeId: dispute.id,
                    escrowId: dispute.escrowId,
                    orderId: dispute.orderId,
                    buyerId: dispute.buyerId,
                    sellerId: dispute.sellerId,
                    requestedBy: command.requesterId,
                    description: dispute.description,
                    evidences: dispute.evidences,
                    moderatorRequestedAt: now.toISOString()
                }
            );

            this.logger.info('Moderator requested for dispute', {
                disputeId: command.disputeId,
                requestedBy: command.requesterId
            });

            return Result.success(updated);
        } catch (error) {
            this.logger.error('Error requesting moderator', error as Error, { disputeId: command.disputeId });
            return Result.failure('An unexpected error occurred');
        }
    }
}
