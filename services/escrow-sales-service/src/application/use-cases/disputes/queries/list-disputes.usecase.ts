import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { ListDisputesQuery } from './list-disputes.query';
import { DisputeRepository, Dispute } from '../../../ports/dispute.repository';
import { DISPUTE_REPOSITORY } from '../../../common/injection-tokens';

export interface ListDisputesResponse {
    items: Dispute[];
    total: number;
    page: number;
    limit: number;
}

@Injectable()
export class ListDisputesUseCase {
    constructor(
        @Inject(DISPUTE_REPOSITORY) private readonly disputeRepository: DisputeRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: ListDisputesQuery): Promise<Result<ListDisputesResponse>> {
        try {
            const { items, total } = await this.disputeRepository.listWithFilters({
                status: query.status,
                buyerId: query.buyerId,
                sellerId: query.sellerId,
                orderId: query.orderId,
                page: query.page,
                limit: query.limit
            });

            return Result.success({
                items,
                total,
                page: query.page,
                limit: query.limit
            });
        } catch (error) {
            this.logger.error('Error listing disputes', error as Error);
            return Result.failure('An unexpected error occurred');
        }
    }
}
