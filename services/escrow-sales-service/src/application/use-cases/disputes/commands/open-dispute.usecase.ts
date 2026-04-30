import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { OpenDisputeCommand } from './open-dispute.command';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { DisputeRepository } from '../../../ports/dispute.repository';
import { ESCROW_REPOSITORY, DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

export interface OpenDisputeResponse {
    disputeId: string;
    escrowId: string;
    orderId: string;
    status: string;
}

@Injectable()
export class OpenDisputeUseCase {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    async execute(command: OpenDisputeCommand): Promise<Result<OpenDisputeResponse>> {
        try {
            const escrow = await this.escrowRepository.findById(command.escrowId);
            if (!escrow) {
                return Result.failure('Escrow not found');
            }

            if (escrow.buyerId !== command.buyerId) {
                return Result.failure('Only the buyer can open a dispute');
            }

            if (!escrow.isUnderReview) {
                return Result.failure('A dispute can only be opened during the review window (UNDER_REVIEW) — all deliveries must be received first');
            }

            const existing = await this.disputeRepository.findByEscrowId(command.escrowId);
            if (existing) {
                return Result.failure('A dispute already exists for this escrow');
            }

            const updatedEscrow = escrow.createDispute();
            await this.escrowRepository.update(updatedEscrow);

            const disputeId = uuidv4();
            const dispute = await this.disputeRepository.create({
                id: disputeId,
                escrowId: command.escrowId,
                orderId: escrow.orderId,
                buyerId: command.buyerId,
                sellerId: escrow.sellerId,
                description: command.description
            });

            await this.kafkaProducer.emit(
                KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_OPENED,
                {
                    disputeId: dispute.id,
                    escrowId: escrow.id,
                    orderId: escrow.orderId,
                    buyerId: escrow.buyerId,
                    sellerId: escrow.sellerId,
                    description: command.description
                }
            );

            this.logger.info('Dispute opened', { disputeId: dispute.id, escrowId: command.escrowId });

            return Result.success({
                disputeId: dispute.id,
                escrowId: escrow.id,
                orderId: escrow.orderId,
                status: dispute.status
            });
        } catch (error) {
            if (error instanceof DomainError) {
                return Result.failure(error.message);
            }
            this.logger.error('Unexpected error in OpenDisputeUseCase', error as Error);
            return Result.failure('An unexpected error occurred');
        }
    }
}
