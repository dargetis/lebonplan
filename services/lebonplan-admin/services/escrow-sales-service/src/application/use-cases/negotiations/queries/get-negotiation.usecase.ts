import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Negotiation } from '../../../../domain/entities/negotiation.entity';
import { Result } from '../../../common/result';
import { GetNegotiationQuery } from './get-negotiation.query';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { AnnounceService, AnnounceInfo } from '../../../ports/announce.service';

// Import tokens
import { NEGOTIATION_REPOSITORY, ANNOUNCE_SERVICE } from '../../../common/injection-tokens';

export interface NegotiationResponse {
    negotiationId: string;
    conversationId: string;
    buyerId: string;
    sellerId: string;
    announceId: string;
    announceTitle: string;
    announceOriginalPrice: number;
    announceOriginalPriceInFCFA: number;
    proposedPrice: number;
    proposedPriceInFCFA: number;
    status: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

@Injectable()
export class GetNegotiationUseCase {
    constructor(
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetNegotiationQuery): Promise<Result<NegotiationResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetNegotiationUseCase', {
            negotiationId: query.negotiationId,
            userId: query.userId
        });

        try {
            // 1. Récupérer la négociation
            const negotiation = await this.negotiationRepository.findById(query.negotiationId);

            if (!negotiation) {
                this.logger.warn('Negotiation not found', {
                    negotiationId: query.negotiationId,
                    userId: query.userId
                });
                return Result.failure('Negotiation not found');
            }

            // 2. Vérifier que l'utilisateur est participant
            if (!negotiation.isParticipant(query.userId)) {
                this.logger.warn('User not authorized to view negotiation', {
                    negotiationId: query.negotiationId,
                    userId: query.userId,
                    buyerId: negotiation.buyerId,
                    sellerId: negotiation.sellerId
                });
                return Result.failure('Not authorized to view this negotiation');
            }

            // 3. Enrichir avec les infos de l'annonce
            const announceInfo = await this.announceService.getAnnounceById(negotiation.announceId);

            if (!announceInfo) {
                this.logger.warn('Announce not found for negotiation', {
                    negotiationId: negotiation.id,
                    announceId: negotiation.announceId
                });
                return Result.failure('Associated announce not found');
            }

            // 4. Préparer la réponse
            const response: NegotiationResponse = {
                negotiationId: negotiation.id,
                conversationId: negotiation.conversationId,
                buyerId: negotiation.buyerId,
                sellerId: negotiation.sellerId,
                announceId: negotiation.announceId,
                announceTitle: announceInfo.title,
                announceOriginalPrice: announceInfo.price,
                announceOriginalPriceInFCFA: announceInfo.price / 100,
                proposedPrice: negotiation.proposedPrice,
                proposedPriceInFCFA: negotiation.proposedPriceInFCFA,
                status: negotiation.status,
                isActive: negotiation.isActive,
                createdAt: negotiation.createdAt,
                updatedAt: negotiation.updatedAt
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetNegotiationUseCase', true, duration, {
                negotiationId: negotiation.id
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetNegotiationUseCase', false, duration);

            this.logger.error('Unexpected error in GetNegotiationUseCase', error as Error, {
                negotiationId: query.negotiationId,
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving negotiation');
        }
    }
}