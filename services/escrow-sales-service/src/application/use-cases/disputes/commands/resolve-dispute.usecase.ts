import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { ResolveDisputeCommand } from './resolve-dispute.command';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { DisputeRepository, Dispute } from '../../../ports/dispute.repository';
import { ESCROW_REPOSITORY, DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

@Injectable()
export class ResolveDisputeUseCase {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    async execute(command: ResolveDisputeCommand): Promise<Result<Dispute>> {
        try {
            const dispute = await this.disputeRepository.findById(command.disputeId);
            if (!dispute) {
                return Result.failure('Dispute not found');
            }

            if (dispute.status !== 'OPEN' && dispute.status !== 'MODERATOR_REQUESTED') {
                return Result.failure('Dispute is already resolved');
            }

            const escrow = await this.escrowRepository.findById(dispute.escrowId);
            if (!escrow) {
                return Result.failure('Escrow not found');
            }

            let updatedEscrow = escrow;
            let disputeStatus: string;
            let refundAmount = 0;
            let sellerAmount = 0;

            if (command.resolution === 'REFUND') {
                updatedEscrow = escrow.setDisputeRefundAmount(escrow.amount).refund();
                disputeStatus = 'RESOLVED_REFUND';
                refundAmount = escrow.amount;
                sellerAmount = 0;

            } else if (command.resolution === 'PARTIAL_REFUND') {
                if (!command.refundAmount || command.refundAmount <= 0 || command.refundAmount >= escrow.amount) {
                    return Result.failure('refundAmount must be a positive value less than the escrow total amount');
                }
                updatedEscrow = escrow
                    .setDisputeRefundAmount(command.refundAmount)
                    .settle();
                disputeStatus = 'RESOLVED_REFUND';
                refundAmount = command.refundAmount;
                sellerAmount = escrow.amount - command.refundAmount;

            } else {
                // NORMAL
                updatedEscrow = escrow.markReadyForSettlement();
                disputeStatus = 'RESOLVED_NORMAL';
                refundAmount = 0;
                sellerAmount = escrow.amount;
            }

            await this.escrowRepository.update(updatedEscrow);

            const now = new Date();
            const updatedDispute = await this.disputeRepository.update(command.disputeId, {
                status: disputeStatus,
                resolvedAt: now,
                resolvedBy: command.adminId,
                resolution: command.resolution,
                resolutionNote: command.resolutionNote
            });

            await this.kafkaProducer.emit(
                KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_RESOLVED,
                {
                    disputeId: dispute.id,
                    escrowId: escrow.id,
                    orderId: escrow.orderId,
                    resolution: command.resolution,
                    buyerId: escrow.buyerId,
                    refundAmount,
                    sellerId: escrow.sellerId,
                    sellerAmount,
                    escrowTotalAmount: escrow.amount,
                    resolvedBy: command.adminId,
                    resolutionNote: command.resolutionNote
                }
            );

            this.logger.info('Dispute resolved by admin', {
                disputeId: command.disputeId,
                resolution: command.resolution,
                adminId: command.adminId
            });

            return Result.success(updatedDispute);
        } catch (error) {
            if (error instanceof DomainError) {
                return Result.failure(error.message);
            }
            this.logger.error('Error resolving dispute', error as Error, { disputeId: command.disputeId });
            return Result.failure('An unexpected error occurred');
        }
    }
}
