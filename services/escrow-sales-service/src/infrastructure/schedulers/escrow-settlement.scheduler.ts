import { Inject, Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';
import { ESCROW_REPOSITORY } from '../../application/common/injection-tokens';
import { EscrowRepository } from '../../application/ports/escrow.repository';

@Injectable()
export class EscrowSettlementScheduler {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    @Cron(CronExpression.EVERY_10_MINUTES)
    async releaseReviewedEscrows(): Promise<void> {
        const cutoff = new Date(Date.now() - (24 * 60 * 60 * 1000));
        const escrows = await this.escrowRepository.findUnderReviewBefore(cutoff);

        if (escrows.length === 0) {
            return;
        }

        for (const escrow of escrows) {
            try {
                if (!escrow.canBeMarkedReadyForSettlement()) {
                    continue;
                }

                const readyEscrow = await this.escrowRepository.update(escrow.markReadyForSettlement());

                await this.kafkaProducer.sendEscrowReadyForSettlement({
                    escrowId: readyEscrow.id,
                    orderId: readyEscrow.orderId,
                    buyerId: readyEscrow.buyerId,
                    sellerId: readyEscrow.sellerId,
                    financialOwnerType: 'USER',
                    financialOwnerId: readyEscrow.sellerId,
                    counterpartyType: 'USER',
                    counterpartyId: readyEscrow.buyerId,
                    platformOwnerId: 'lebonplan',
                    amount: readyEscrow.amount,
                    amountInFCFA: readyEscrow.amountInFCFA,
                    shippingId: readyEscrow.deliveryIds[0] ?? null,
                    readyForSettlementAt: readyEscrow.readyForSettlementAt?.toISOString(),
                    settlementTrigger: 'REVIEW_TIMEOUT',
                    sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_READY_FOR_SETTLEMENT,
                });
            } catch (error) {
                this.logger.error('Failed to project escrow to READY_FOR_SETTLEMENT', error as Error, {
                    escrowId: escrow.id,
                    orderId: escrow.orderId,
                    sellerId: escrow.sellerId,
                });
            }
        }
    }
}
