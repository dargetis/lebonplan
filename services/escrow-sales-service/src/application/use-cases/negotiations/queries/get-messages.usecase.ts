import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetMessagesQuery } from './get-messages.query';
import { MessageRepository, PaginatedMessages } from '../../../ports/message.repository';
import { NegotiationRepository } from '../../../ports/negotiation.repository';

import { MESSAGE_REPOSITORY, NEGOTIATION_REPOSITORY } from '../../../common/injection-tokens';

export interface MessageResponse {
    messageId: string;
    negotiationId: string;
    senderId: string;
    message: string;
    type: string;
    isSystemMessage: boolean;
    createdAt: Date;
}

export interface GetMessagesResponse {
    messages: MessageResponse[];
    pagination: {
        hasMore: boolean;
        nextCursor?: string;
        totalCount: number;
        limit: number;
    };
}

@Injectable()
export class GetMessagesUseCase {
    constructor(
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetMessagesQuery): Promise<Result<GetMessagesResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetMessagesUseCase', {
            negotiationId: query.negotiationId,
            userId: query.userId,
            limit: query.limit,
            cursor: query.cursor
        });

        try {
            // 1. Vérifier que la négociation existe et que l'user est participant
            const negotiation = await this.negotiationRepository.findById(query.negotiationId);

            if (!negotiation) {
                this.logger.warn('Negotiation not found for messages', {
                    negotiationId: query.negotiationId,
                    userId: query.userId
                });
                return Result.failure('Negotiation not found');
            }

            if (!negotiation.isParticipant(query.userId)) {
                this.logger.warn('User not authorized to view messages', {
                    negotiationId: query.negotiationId,
                    userId: query.userId
                });
                return Result.failure('Not authorized to view messages in this negotiation');
            }

            // 2. Récupérer les messages avec pagination
            const paginatedMessages = await this.messageRepository.findByNegotiationId(
                query.negotiationId,
                {
                    limit: query.limit,
                    cursor: query.cursor
                }
            );

            // 3. Mapper vers la réponse
            const messages: MessageResponse[] = paginatedMessages.messages.map(message => ({
                messageId: message.id,
                negotiationId: message.negotiationId,
                senderId: message.senderId,
                message: message.message,
                type: message.type,
                isSystemMessage: message.isSystemMessage,
                createdAt: message.createdAt
            }));

            const response: GetMessagesResponse = {
                messages,
                pagination: {
                    hasMore: paginatedMessages.hasMore,
                    nextCursor: paginatedMessages.nextCursor,
                    totalCount: paginatedMessages.totalCount,
                    limit: query.limit
                }
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetMessagesUseCase', true, duration, {
                negotiationId: query.negotiationId,
                messageCount: messages.length,
                hasMore: paginatedMessages.hasMore
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetMessagesUseCase', false, duration);

            this.logger.error('Unexpected error in GetMessagesUseCase', error as Error, {
                negotiationId: query.negotiationId,
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving messages');
        }
    }
}