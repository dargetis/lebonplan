import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetConversationMessagesQuery } from './get-conversation-messages.query';
import { MessageRepository, PaginatedMessages } from '../../../ports/message.repository';
import { ConversationRepository } from '../../../ports/conversation.repository';

import { MESSAGE_REPOSITORY, CONVERSATION_REPOSITORY } from '../../../common/injection-tokens';

export interface MessageResponse {
    messageId: string;
    conversationId: string;
    senderId: string;
    message: string;
    type: string;
    isSystemMessage: boolean;
    createdAt: Date;
}

export interface GetConversationMessagesResponse {
    messages: MessageResponse[];
    pagination: {
        hasMore: boolean;
        nextCursor?: string;
        totalCount: number;
        limit: number;
    };
}

@Injectable()
export class GetConversationMessagesUseCase {
    constructor(
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetConversationMessagesQuery): Promise<Result<GetConversationMessagesResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetConversationMessagesUseCase', {
            conversationId: query.conversationId,
            userId: query.userId,
            limit: query.limit,
            cursor: query.cursor
        });

        try {
            // 1. Vérifier que la conversation existe et que l'user est participant
            const conversation = await this.conversationRepository.findById(query.conversationId);

            if (!conversation) {
                this.logger.warn('Conversation not found for messages', {
                    conversationId: query.conversationId,
                    userId: query.userId
                });
                return Result.failure('Conversation not found');
            }

            if (!conversation.isParticipant(query.userId)) {
                this.logger.warn('User not authorized to view messages', {
                    conversationId: query.conversationId,
                    userId: query.userId
                });
                return Result.failure('Not authorized to view messages in this conversation');
            }

            // 2. Récupérer les messages avec pagination
            const paginatedMessages = await this.messageRepository.findByConversationId(
                query.conversationId,
                {
                    limit: query.limit,
                    cursor: query.cursor
                }
            );

            // 3. Mapper vers la réponse
            const messages: MessageResponse[] = paginatedMessages.messages.map(message => ({
                messageId: message.id,
                conversationId: message.conversationId,
                senderId: message.senderId,
                message: message.content,
                type: message.type,
                isSystemMessage: message.isSystemMessage,
                createdAt: message.createdAt
            }));

            const response: GetConversationMessagesResponse = {
                messages,
                pagination: {
                    hasMore: paginatedMessages.hasMore,
                    nextCursor: paginatedMessages.nextCursor,
                    totalCount: paginatedMessages.totalCount,
                    limit: query.limit
                }
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetConversationMessagesUseCase', true, duration, {
                conversationId: query.conversationId,
                messageCount: messages.length,
                hasMore: paginatedMessages.hasMore
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetConversationMessagesUseCase', false, duration);

            this.logger.error('Unexpected error in GetConversationMessagesUseCase', error as Error, {
                conversationId: query.conversationId,
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving messages');
        }
    }
}