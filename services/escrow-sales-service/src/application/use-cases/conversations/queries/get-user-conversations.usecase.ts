import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { GetUserConversationsQuery } from './get-user-conversations.query';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { CONVERSATION_REPOSITORY } from '../../../common/injection-tokens';

export interface UserConversationsResponse {
    conversations: ConversationListItem[];
    totalCount: number;
    hasMore: boolean;
}

export interface ConversationListItem {
    conversationId: string;
    buyerId: string; // ✅ AJOUTÉ : vrai buyerId de la conversation
    sellerId: string; // ✅ AJOUTÉ : vrai sellerId de la conversation
    otherParticipantId: string;
    isArchivedByUser: boolean;
    isArchivedByBoth: boolean; // ✅ AJOUTÉ : pour le contrôleur
    lastMessage?: {
        content: string;
        senderId: string;
        createdAt: Date;
        type: string;
    };
    unreadCount: number;
    negotiationCount: number;
    activeCouponsCount: number;
    createdAt: Date;
    lastActivityAt: Date;
}

@Injectable()
export class GetUserConversationsUseCase {
    constructor(
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetUserConversationsQuery): Promise<Result<UserConversationsResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetUserConversationsUseCase', {
            userId: query.userId,
            includeArchived: query.includeArchived,
            limit: query.limit,
            offset: query.offset
        });

        try {
            // 1. Récupérer les conversations de l'utilisateur
            const conversations = await this.conversationRepository.findByUserId(
                query.userId,
                query.includeArchived,
                query.limit,
                query.offset
            );

            // 2. Compter le total
            const totalCount = await this.conversationRepository.countByUserId(
                query.userId,
                query.includeArchived
            );

            // 3. Mapper vers le format de réponse
            const conversationItems: ConversationListItem[] = conversations.map(conv => {
                const isArchivedByUser = query.userId === conv.buyerId
                    ? conv.archivedByBuyer
                    : conv.archivedBySeller;

                const otherParticipantId = conv.getOtherParticipant(query.userId);

                return {
                    conversationId: conv.id,
                    buyerId: conv.buyerId, // ✅ AJOUTÉ : vrai buyerId
                    sellerId: conv.sellerId, // ✅ AJOUTÉ : vrai sellerId
                    otherParticipantId: otherParticipantId || '',
                    isArchivedByUser,
                    isArchivedByBoth: conv.isArchivedByBoth,
                    lastMessage: conv.lastMessage ? {
                        content: conv.lastMessage.content,
                        senderId: conv.lastMessage.senderId,
                        createdAt: conv.lastMessage.createdAt,
                        type: conv.lastMessage.type
                    } : undefined,
                    unreadCount: conv.unreadCount,
                    negotiationCount: conv.negotiationCount,
                    activeCouponsCount: conv.activeCouponsCount,
                    createdAt: conv.createdAt,
                    lastActivityAt: conv.lastActivityAt
                };
            });

            // 4. Préparer la réponse
            const response: UserConversationsResponse = {
                conversations: conversationItems,
                totalCount,
                hasMore: (query.offset + query.limit) < totalCount
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetUserConversationsUseCase', true, duration, {
                userId: query.userId,
                conversationCount: conversations.length,
                totalCount
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetUserConversationsUseCase', false, duration);

            this.logger.error('Unexpected error in GetUserConversationsUseCase', error as Error, {
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving conversations');
        }
    }
}