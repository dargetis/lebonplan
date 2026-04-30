import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { CloseDisputeByAgreementCommand } from './close-dispute-by-agreement.command';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { DisputeRepository, Dispute } from '../../../ports/dispute.repository';
import { ESCROW_REPOSITORY, DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

@Injectable()
export class CloseDisputeByAgreementUseCase {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    async execute(command: CloseDisputeByAgreementCommand): Promise<Result<Dispute>> {
        try {
            const dispute = await this.disputeRepository.findById(command.disputeId);
            if (!dispute) {
                return Result.failure('Dispute not found');
            }

            if (dispute.buyerId !== command.buyerId) {
                return Result.failure('Only the buyer can close a dispute by agreement');
            }

            if (dispute.status !== 'OPEN') {
                return Result.failure('A dispute can only be closed by agreement when it is OPEN — once a moderator has been requested, only an admin can resolve it');
            }

            const escrow = await this.escrowRepository.findById(dispute.escrowId);
            if (!escrow) {
                return Result.failure('Escrow not found');
            }

            const now = new Date();
            const updatedDispute = await this.disputeRepository.update(command.disputeId, {
                status: 'RESOLVED_NORMAL',
                resolvedAt: now,
                resolvedBy: command.buyerId,
                resolution: 'NORMAL'
            });

            const updatedEscrow = escrow.markReadyForSettlement();
            await this.escrowRepository.update(updatedEscrow);

            await this.kafkaProducer.emit(
                KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_CLOSED_BY_AGREEMENT,
                {
                    disputeId: dispute.id,
                    escrowId: escrow.id,
                    orderId: escrow.orderId,
                    resolution: 'NORMAL',
                    buyerId: escrow.buyerId,
                    refundAmount: 0,
                    sellerId: escrow.sellerId,
                    sellerAmount: escrow.amount,
                    escrowTotalAmount: escrow.amount
                }
            );

            this.logger.info('Dispute closed by agreement', { disputeId: command.disputeId });

            return Result.success(updatedDispute);
        } catch (error) {
            if (error instanceof DomainError) {
                return Result.failure(error.message);
            }
            this.logger.error('Error closing dispute by agreement', error as Error, { disputeId: command.disputeId });
            return Result.failure('An unexpected error occurred');
        }
    }
}
