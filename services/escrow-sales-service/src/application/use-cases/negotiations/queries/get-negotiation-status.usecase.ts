import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetNegotiationStatusQuery } from './get-negotiation-status.query';
import { NegotiationRepository } from '../../../ports/negotiation.repository';

import { NEGOTIATION_REPOSITORY } from '../../../common/injection-tokens';

export interface NegotiationStatusResponse {
    hasActiveNegotiation: boolean;
    negotiationId?: string;
    status?: string;
    proposedPrice?: number;
    proposedPriceInFCFA?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

@Injectable()
export class GetNegotiationStatusUseCase {
    constructor(
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetNegotiationStatusQuery): Promise<Result<NegotiationStatusResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetNegotiationStatusUseCase', {
            announceId: query.announceId,
            buyerId: query.buyerId
        });

        try {
            // Chercher une négociation existante pour cette annonce et ce buyer
            const existingNegotiation = await this.negotiationRepository.findByAnnounceAndBuyer(
                query.announceId,
                query.buyerId
            );

            let response: NegotiationStatusResponse;

            if (!existingNegotiation) {
                // Aucune négociation existante
                response = {
                    hasActiveNegotiation: false
                };
            } else {
                // Négociation trouvée
                response = {
                    hasActiveNegotiation: existingNegotiation.isActive,
                    negotiationId: existingNegotiation.id,
                    status: existingNegotiation.status,
                    proposedPrice: existingNegotiation.proposedPrice,
                    proposedPriceInFCFA: existingNegotiation.proposedPriceInFCFA,
                    createdAt: existingNegotiation.createdAt,
                    updatedAt: existingNegotiation.updatedAt
                };
            }

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetNegotiationStatusUseCase', true, duration, {
                announceId: query.announceId,
                buyerId: query.buyerId,
                hasActiveNegotiation: response.hasActiveNegotiation
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetNegotiationStatusUseCase', false, duration);

            this.logger.error('Unexpected error in GetNegotiationStatusUseCase', error as Error, {
                announceId: query.announceId,
                buyerId: query.buyerId
            });

            return Result.failure('An unexpected error occurred while checking negotiation status');
        }
    }
}