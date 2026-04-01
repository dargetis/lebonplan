import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetUserNegotiationsQuery } from './get-user-negotiations.query';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { AnnounceService } from '../../../ports/announce.service';

import { NEGOTIATION_REPOSITORY, CONVERSATION_REPOSITORY, ANNOUNCE_SERVICE } from '../../../common/injection-tokens';

export interface UserNegotiationResponse {
    negotiationId: string;
    conversationId: string;
    announceId: string;
    announceTitle: string;
    announceOriginalPrice: number;
    announceOriginalPriceInFCFA: number;
    proposedPrice: number;
    proposedPriceInFCFA: number;
    status: string;
    isActive: boolean;
    otherParticipantId: string; // L'autre participant (buyer ou seller)
    role: 'BUYER' | 'SELLER'; // Rôle de l'user dans cette négociation
    createdAt: Date;
    updatedAt: Date;
}

@Injectable()
export class GetUserNegotiationsUseCase {
    constructor(
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetUserNegotiationsQuery): Promise<Result<UserNegotiationResponse[]>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetUserNegotiationsUseCase', {
            userId: query.userId
        });

        try {
            // 1. Récupérer toutes les négociations de l'utilisateur
            const negotiations = await this.negotiationRepository.findByUserId(query.userId);

            // 2. Enrichir avec les infos des annonces
            const enrichedNegotiations: UserNegotiationResponse[] = [];

            for (const negotiation of negotiations) {
                try {
                    // Récupérer la conversation pour obtenir buyerId et sellerId
                    const conversation = await this.conversationRepository.findById(negotiation.conversationId);
                    
                    if (!conversation) {
                        this.logger.warn('Conversation not found for negotiation', {
                            negotiationId: negotiation.id,
                            conversationId: negotiation.conversationId
                        });
                        continue;
                    }

                    // Récupérer les infos de l'annonce
                    const announceInfo = await this.announceService.getAnnounceById(negotiation.announceId);

                    if (!announceInfo) {
                        // Log warning mais continuer avec les autres
                        this.logger.warn('Announce not found for negotiation', {
                            negotiationId: negotiation.id,
                            announceId: negotiation.announceId
                        });
                        continue;
                    }

                    // Déterminer le rôle et l'autre participant avec les données de conversation
                    const role = conversation.buyerId === query.userId ? 'BUYER' : 'SELLER';
                    const otherParticipantId = negotiation.getOtherParticipant(query.userId, conversation) || '';

                    const enrichedNegotiation: UserNegotiationResponse = {
                        negotiationId: negotiation.id,
                        conversationId: negotiation.conversationId,
                        announceId: negotiation.announceId,
                        announceTitle: announceInfo.title,
                        announceOriginalPrice: announceInfo.price,
                        announceOriginalPriceInFCFA: announceInfo.price / 100,
                        proposedPrice: negotiation.proposedPrice,
                        proposedPriceInFCFA: negotiation.proposedPriceInFCFA,
                        status: negotiation.status,
                        isActive: negotiation.isActive,
                        otherParticipantId,
                        role,
                        createdAt: negotiation.createdAt,
                        updatedAt: negotiation.updatedAt
                    };

                    enrichedNegotiations.push(enrichedNegotiation);
                } catch (error) {
                    this.logger.warn('Error processing negotiation', {
                        error: error as Error,
                        negotiationId: negotiation.id,
                        userId: query.userId
                    });
                    // Continue avec les autres négociations
                }
            }

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetUserNegotiationsUseCase', true, duration, {
                userId: query.userId,
                negotiationCount: enrichedNegotiations.length
            });

            return Result.success(enrichedNegotiations);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetUserNegotiationsUseCase', false, duration);

            this.logger.error('Unexpected error in GetUserNegotiationsUseCase', error as Error, {
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving negotiations');
        }
    }
}
